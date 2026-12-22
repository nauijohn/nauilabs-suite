import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, MathUtils, type PerspectiveCamera, Sphere, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { createFrameMeter } from '../app/frameMeter';
import { GROUND } from '../app/palette';
import type { Timeline } from '../app/timeline-store';
import type { CityIndex, GroundArrays, MeshArrays } from '../city/mesh';
import { BOUNDS, cameraPosition, type CameraView, framedFor, HOME, homeFor, tweenView, viewFrom } from './camera';
import { createCityMaterial, showPicked, showYear } from './materials';
import { createPicker } from './pick';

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
  /** A building to light up, or null. */
  highlight: number | null;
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
export default function CityScene({
  mesh,
  timeline,
  reducedMotion,
  view,
  onPoint,
  highlight,
  onSlow,
  onFail,
  onReady,
  pixelRatio,
}: CitySceneProps) {
  const [x, y, z] = cameraPosition(HOME);
  // Taking the scene down throws its graphics context away, and the browser reports that like any other loss. Only a loss while it is up is a failure.
  const up = useRef(true);
  useEffect(() => {
    up.current = true;
    return () => {
      up.current = false;
    };
  }, []);
  return (
    <Canvas
      camera={{ position: [x, y, z], fov: 32, near: 20, far: 90000 }}
      dpr={pixelRatio}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      frameloop="demand"
      onCreated={({ gl }) => {
        // Neither of these throws, so each is reported by hand: to the page, and to the console for whoever is debugging.
        gl.domElement.addEventListener('webglcontextlost', () => {
          if (!up.current) return;
          console.warn('Strata: the graphics context was lost.');
          onFail();
        });
        gl.debug.onShaderError = (context, program) => {
          console.error('Strata: a shader would not build.', context.getProgramInfoLog(program));
          onFail();
        };
      }}
    >
      <color attach="background" args={[GROUND.water]} />
      <Ground arrays={mesh.land} colour={GROUND.land} order={0} />
      <Ground arrays={mesh.parks} colour={GROUND.park} order={1} />
      <Buildings
        mesh={mesh}
        timeline={timeline}
        reducedMotion={reducedMotion}
        onReady={onReady}
        onPoint={onPoint}
        highlight={highlight}
      />
      <Controls view={view} reducedMotion={reducedMotion} />
      <Meter onSlow={onSlow} />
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

/** How far a finger or a mouse button may travel, in pixels, and still count as a tap rather than a drag. */
const TAP_SLOP = 6;

function Buildings({
  mesh,
  timeline,
  reducedMotion,
  onReady,
  onPoint,
  highlight,
}: Pick<CitySceneProps, 'mesh' | 'timeline' | 'reducedMotion' | 'onReady' | 'onPoint' | 'highlight'>) {
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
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

  /** The building the page is showing as picked: what the pointer last reported, unless the page has since chosen another. */
  const reported = useRef<number | null>(null);
  useEffect(() => {
    showPicked(material, highlight);
    reported.current = highlight;
    invalidate();
  }, [material, highlight, invalidate]);

  // Pointing: a mouse points by hovering, a finger by tapping. Neither points while it is dragging the camera.
  useEffect(() => {
    const canvas = gl.domElement;
    const picker = createPicker(gl, camera, geometry, material.uniforms['uYear']!);
    let waiting: { x: number; y: number } | null = null;
    let frame = 0;
    let pressed: { x: number; y: number } | null = null;
    // Say so only when the answer changes, however much the pointer moves.
    const point = (id: number | null) => {
      if (id === reported.current) return;
      reported.current = id;
      onPoint(id);
    };
    // At most one look per frame, however fast the pointer moves.
    const look = (event: PointerEvent) => {
      // Measured from the canvas's own box: an event's offsetX is not to be trusted on a zoomed page.
      const box = canvas.getBoundingClientRect();
      waiting = { x: event.clientX - box.left, y: event.clientY - box.top };
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        if (waiting) point(picker.at(waiting.x, waiting.y));
        waiting = null;
      });
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.buttons === 0) look(event);
    };
    const down = (event: PointerEvent) => {
      pressed = { x: event.clientX, y: event.clientY };
    };
    const up = (event: PointerEvent) => {
      const tapped = pressed && Math.hypot(event.clientX - pressed.x, event.clientY - pressed.y) <= TAP_SLOP;
      pressed = null;
      if (tapped) look(event);
    };
    const leave = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') point(null);
    };
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointerleave', leave);
    return () => {
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(frame);
      picker.dispose();
    };
  }, [gl, camera, geometry, material, onPoint]);

  // The shader moves vertices, so the mesh's own bounds say nothing about where it is drawn.
  return <mesh geometry={geometry} material={material} renderOrder={2} frustumCulled={false} />;
}

/** A frame should take no longer than this: thirty frames a second. */
const FRAME_BUDGET_MS = 33.4;
/** How many moving frames are watched before saying whether the device keeps up. */
const FRAMES_WATCHED = 45;

/**
 * Watches how long frames take while the scene is moving, and says so when
 * the typical one misses the budget. It may say so more than once: the page
 * decides what to do each time.
 */
function Meter({ onSlow }: Pick<CitySceneProps, 'onSlow'>) {
  const meter = useMemo(() => createFrameMeter({ budgetMs: FRAME_BUDGET_MS, frames: FRAMES_WATCHED }), []);
  const last = useRef<number | null>(null);
  useFrame(() => {
    const now = performance.now();
    // The scene rests between changes; the meter itself sets aside the long gap a rest leaves.
    if (last.current !== null && meter.sample(now - last.current) === 'slow') onSlow();
    last.current = now;
  });
  return null;
}

/** How long the camera takes to fly to a view it was asked for. */
const FLIGHT_MS = 1600;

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

  // A flight to a view that was asked for. It runs on the clock, not on frame counts, so a slow frame cannot stretch it.
  const flight = useRef<{ from: CameraView; to: CameraView; began: number } | null>(null);
  const place = useCallback(
    (at: CameraView) => {
      const made = controls.current;
      if (!made) return;
      made.target.set(at.target[0], 0, 0 - at.target[1]);
      camera.position.set(...cameraPosition(at));
      made.update();
      invalidate();
    },
    [camera, invalidate],
  );

  // Read when a view is asked for. Kept out of that effect's dependencies: changing the setting later must not replay the last flight.
  const calm = useRef(reducedMotion);
  useEffect(() => {
    calm.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const made = controls.current;
    if (!view || !made) return;
    const to = framedFor(view, canvas.clientWidth / Math.max(canvas.clientHeight, 1));
    if (calm.current) {
      flight.current = null;
      place(to);
      return;
    }
    const from = viewFrom(camera.position.toArray(), [made.target.x, 0 - made.target.z]);
    flight.current = { from, to, began: performance.now() };
    invalidate();
    // Whoever takes hold of the camera mid-flight keeps it.
    const takeOver = () => {
      flight.current = null;
    };
    made.addEventListener('start', takeOver);
    return () => made.removeEventListener('start', takeOver);
  }, [view, camera, canvas, invalidate, place]);

  useFrame((_, delta) => {
    const made = controls.current;
    if (!made) return;
    const flying = flight.current;
    if (flying) {
      const t = Math.min((performance.now() - flying.began) / FLIGHT_MS, 1);
      // Ease in and out: leave gently, arrive gently.
      const eased = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      if (t >= 1) flight.current = null;
      place(tweenView(flying.from, flying.to, eased));
      return;
    }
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
