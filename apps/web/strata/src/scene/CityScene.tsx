import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, MathUtils, Sphere, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { GROUND } from '../app/palette';
import type { Timeline } from '../app/timeline-store';
import type { CityIndex, GroundArrays, MeshArrays } from '../city/mesh';
import { BOUNDS, cameraPosition, type CameraView, HOME, homeFor } from './camera';
import { createCityMaterial, showYear } from './materials';

export type CitySceneProps = {
  mesh: MeshArrays;
  index: CityIndex;
  timeline: Timeline;
  /** With reduced motion the scene jumps to a year or a view instead of gliding. */
  reducedMotion: boolean;
  /** A view to fly to; null leaves the camera where the person put it. */
  view: CameraView | null;
  /** The building under the pointer or finger, or null for none. */
  onPoint: (id: number | null) => void;
  /** The scene is drawing too slowly for this device. */
  onSlow: () => void;
  /** The scene can no longer draw: the context was lost or a shader would not build. Neither throws. */
  onFail: () => void;
  /** The city has been drawn for the first time. */
  onReady: () => void;
  pixelRatio: number;
};

/** A sphere around the whole island: the mesh never leaves it, so three.js need not measure 1.2 million vertices. */
const ISLAND = new Sphere(new Vector3(-600, 200, 100), 13500);

/**
 * Manhattan in 3D. Drag to turn, right-drag or two fingers to move, wheel or
 * pinch to zoom. It draws only when something changes: the year, the camera,
 * or the size of the window.
 *
 * A default export, because the whole file is loaded on demand (App): three.js
 * is large, and a browser without WebGL should never download it.
 */
export default function CityScene({ mesh, timeline, reducedMotion, view, onFail, onReady, pixelRatio }: CitySceneProps) {
  const [x, y, z] = cameraPosition(HOME);
  return (
    <Canvas
      camera={{ position: [x, y, z], fov: 32, near: 20, far: 90000 }}
      dpr={pixelRatio}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      frameloop="demand"
      onCreated={({ gl }) => {
        gl.domElement.addEventListener('webglcontextlost', onFail);
        gl.debug.onShaderError = () => onFail();
      }}
    >
      <color attach="background" args={[GROUND.water]} />
      <Ground arrays={mesh.land} colour={GROUND.land} order={0} />
      <Ground arrays={mesh.parks} colour={GROUND.park} order={1} />
      <Buildings mesh={mesh} timeline={timeline} reducedMotion={reducedMotion} onReady={onReady} />
      <Controls view={view} reducedMotion={reducedMotion} />
    </Canvas>
  );
}

function geometryOf(positions: Float32Array, indices: Uint32Array): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.boundingSphere = ISLAND;
  return geometry;
}

/** The land or the parks: flat colour on the ground. Parks are drawn second and skip the depth test, so they never flicker against the land under them. */
function Ground({ arrays, colour, order }: { arrays: GroundArrays; colour: string; order: number }) {
  const geometry = useMemo(() => geometryOf(arrays.positions, arrays.indices), [arrays]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} renderOrder={order}>
      <meshBasicMaterial color={colour} depthTest={order === 0} depthWrite={order === 0} />
    </mesh>
  );
}

function Buildings({
  mesh,
  timeline,
  reducedMotion,
  onReady,
}: Pick<CitySceneProps, 'mesh' | 'timeline' | 'reducedMotion' | 'onReady'>) {
  const invalidate = useThree((state) => state.invalidate);
  const geometry = useMemo(() => {
    const made = geometryOf(mesh.positions, mesh.indices);
    made.setAttribute('aYear', new BufferAttribute(mesh.years, 1));
    made.setAttribute('aEra', new BufferAttribute(mesh.eras, 1));
    made.setAttribute('aId', new BufferAttribute(mesh.ids, 1));
    return made;
  }, [mesh]);
  const material = useMemo(() => createCityMaterial(timeline.getState().position), [timeline]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  // The year on show glides after the timeline, so a jump of the slider is a quick rise, not a pop.
  const shown = useRef(timeline.getState().position);
  const drawn = useRef(false);
  useEffect(() => timeline.subscribe(() => invalidate()), [timeline, invalidate]);
  useFrame((_, delta) => {
    const gap = timeline.getState().position - shown.current;
    if (gap !== 0) {
      // A frame drawn after a rest reports the whole rest as its delta: never glide further than a slow frame would.
      const share = 1 - Math.exp(-Math.min(delta, 1 / 30) * 14);
      shown.current = reducedMotion || Math.abs(gap) < 0.01 ? shown.current + gap : shown.current + gap * share;
      invalidate();
    }
    showYear(material, shown.current);
    if (!drawn.current) {
      drawn.current = true;
      onReady();
    }
  });

  // The shader moves vertices, so the mesh's own bounds say nothing about where it is drawn.
  return <mesh geometry={geometry} material={material} renderOrder={2} frustumCulled={false} />;
}

function Controls({ view, reducedMotion }: Pick<CitySceneProps, 'view' | 'reducedMotion'>) {
  const camera = useThree((state) => state.camera);
  const canvas = useThree((state) => state.gl.domElement);
  const invalidate = useThree((state) => state.invalidate);
  const controls = useRef<OrbitControls | null>(null);

  // Made in an effect, not during render: the controls listen on the canvas from the moment they exist.
  useEffect(() => {
    const made = new OrbitControls(camera, canvas);
    // Moving slides along the ground, as on a map, whichever way the camera is tilted.
    made.screenSpacePanning = false;
    made.enableDamping = true;
    made.dampingFactor = 0.12;
    made.zoomToCursor = true;
    made.minDistance = 250;
    made.maxDistance = 26000;
    // Never level with the ground, and never under it.
    made.maxPolarAngle = MathUtils.degToRad(82);
    // Start from the home view, set back as far as this window's shape needs.
    const home = homeFor(canvas.clientWidth / Math.max(canvas.clientHeight, 1));
    made.target.set(home.target[0], 0, 0 - home.target[1]);
    camera.position.set(...cameraPosition(home));
    made.maxDistance = Math.max(26000, home.distance * 1.2);
    made.update();
    const moved = () => invalidate();
    made.addEventListener('change', moved);
    controls.current = made;
    return () => {
      made.removeEventListener('change', moved);
      made.dispose();
      controls.current = null;
    };
  }, [camera, canvas, invalidate]);

  useEffect(() => {
    const made = controls.current;
    if (!view || !made) return;
    // Task 9 turns this jump into a flight.
    made.target.set(view.target[0], 0, 0 - view.target[1]);
    camera.position.set(...cameraPosition(view));
    made.update();
    invalidate();
  }, [view, camera, invalidate, reducedMotion]);

  useFrame((_, delta) => {
    const made = controls.current;
    if (!made) return;
    // Keep the point being looked at on the island and on the ground.
    made.target.set(
      MathUtils.clamp(made.target.x, BOUNDS.west, BOUNDS.east),
      0,
      MathUtils.clamp(made.target.z, 0 - BOUNDS.north, 0 - BOUNDS.south),
    );
    made.update(delta);
  });
  return null;
}
