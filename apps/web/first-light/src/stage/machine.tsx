/* oxlint-disable react/immutability, react/refs -- three.js scene objects are imperative by design. */
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import {
  Group,
  Mesh,
  MeshStandardMaterial,
  PointLight,
  DirectionalLight,
  Color,
  EquirectangularReflectionMapping,
  Raycaster,
  Vector2,
} from 'three';
import { sceneDaylight, leverAngle, type PourStore } from '#lib/pour';
import { HOODS, type HoodId } from '#lib/hoods';
import { pullFromDrag } from './lever-drag';
import { play } from '#lib/sound';
import type { ThreeEvent } from '@react-three/fiber';

export function Machine({
  pour,
  hood,
  reducedMotion,
}: {
  pour: PourStore;
  hood: HoodId;
  reducedMotion: boolean;
}) {
  const gltf = useLoader(GLTFLoader, '/models/machine.glb', (loader) =>
    loader.setMeshoptDecoder(MeshoptDecoder),
  );
  const environment = useLoader(HDRLoader, '/models/studio.hdr');
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const lever = useRef<Group>(null);
  const hoodMaterial = useRef<MeshStandardMaterial>(null);
  const warm = useRef<PointLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const nudgeStart = useRef<number | null>(null);
  const model = useMemo(() => {
    const clone = gltf.scene.clone(true);
    let leverNode: Group | null = null;
    clone.traverse((object) => {
      if (object.name === 'wgsby-cm1-lever') leverNode = object as Group;
      if (object instanceof Mesh) {
        const material = (object.material as MeshStandardMaterial).clone();
        object.material = material;
        if (object.name.includes('transp')) {
          material.depthWrite = false;
          hoodMaterial.current = material;
        } else {
          material.transparent = false;
          material.depthWrite = true;
        }
      }
    });
    return { clone, leverNode };
  }, [gltf.scene]);
  useEffect(() => {
    environment.mapping = EquirectangularReflectionMapping;
    scene.environment = environment;
    return () => {
      scene.environment = null;
    };
  }, [environment, scene]);
  useEffect(() => pour.subscribe(invalidate), [invalidate, pour]);
  useEffect(() => {
    if (reducedMotion) return;
    const timeout = window.setTimeout(() => {
      if (pour.getState().phase !== 'ready') return;
      nudgeStart.current = performance.now();
      invalidate();
    }, 700);
    return () => {
      clearTimeout(timeout);
      nudgeStart.current = null;
    };
  }, [invalidate, pour, reducedMotion]);
  useFrame(() => {
    const state = pour.getState();
    const light = sceneDaylight(state, reducedMotion);
    let angle = leverAngle(state);
    if (nudgeStart.current !== null) {
      const progress = (performance.now() - nudgeStart.current) / 450;
      if (progress >= 1 || state.phase !== 'ready') nudgeStart.current = null;
      else {
        angle = 0.1 * Math.sin(Math.PI * progress);
        invalidate();
      }
    }
    if (lever.current) lever.current.rotation.z = angle;
    if (hoodMaterial.current) hoodMaterial.current.color.set(HOODS[hood].color);
    scene.environmentIntensity = 0.55 + light * 0.45;
    if (sun.current) {
      sun.current.intensity = 1.4 + light * 1.6;
      sun.current.color.copy(
        new Color('#7f9cff').lerp(new Color('#ffe2a8'), light),
      );
    }
    if (warm.current) warm.current.intensity = 2600 * (1 - light);
  });
  return (
    <>
      <primitive object={model.clone} />
      {model.leverNode && (
        <LeverPivot
          model={model.clone}
          leverNode={model.leverNode}
          lever={lever}
          pour={pour}
        />
      )}
      <directionalLight ref={sun} position={[-120, 80, -90]} />
      <pointLight
        ref={warm}
        color="#ffb35c"
        position={[-34, 34, 22]}
        decay={2}
      />
    </>
  );
}

function LeverPivot({
  model,
  leverNode,
  lever,
  pour,
}: {
  model: Group;
  leverNode: Group;
  lever: React.RefObject<Group | null>;
  pour: PourStore;
}) {
  const startY = useRef<number | null>(null);
  const hitArea = useRef<Mesh>(null);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const stopListening = useRef<() => void>(() => undefined);
  useEffect(() => () => stopListening.current(), []);
  useEffect(() => {
    const canvas = gl.domElement;
    const touch = (event: TouchEvent) => {
      const area = hitArea.current;
      const point = event.touches[0];
      if (!area || !point) return;
      const bounds = canvas.getBoundingClientRect();
      const raycaster = new Raycaster();
      raycaster.setFromCamera(
        new Vector2(
          ((point.clientX - bounds.left) / bounds.width) * 2 - 1,
          -((point.clientY - bounds.top) / bounds.height) * 2 + 1,
        ),
        camera,
      );
      if (raycaster.intersectObject(area).length) event.preventDefault();
    };
    canvas.addEventListener('touchstart', touch, { passive: false });
    return () => canvas.removeEventListener('touchstart', touch);
  }, [camera, gl]);
  useEffect(() => {
    const pivot = lever.current;
    if (!pivot) return;
    model.updateMatrixWorld(true);
    pivot.attach(leverNode);
  }, [lever, leverNode, model]);
  const cancel = useCallback(() => {
    startY.current = null;
    stopListening.current();
    pour.cancel();
  }, [pour]);
  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel();
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [cancel]);
  const listen = () => {
    const move = (event: PointerEvent) => {
      if (startY.current !== null)
        pour.drag(pullFromDrag(startY.current, event.clientY, 180));
    };
    const up = () => {
      if (startY.current === null) return;
      startY.current = null;
      stopListening.current();
      if (pour.getState().pull >= 0.6) play('clank');
      pour.release();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    stopListening.current = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      stopListening.current = () => undefined;
    };
  };
  return (
    <group ref={lever} position={[-7.43, 45.35, 0]}>
      <mesh
        ref={hitArea}
        position={[0, 20, 0]}
        onPointerOver={(event) => {
          const target = event.nativeEvent.target as HTMLElement;
          target.classList.add('cursor-grab', 'touch-none');
        }}
        onPointerOut={(event) => {
          if (startY.current !== null) return;
          const target = event.nativeEvent.target as HTMLElement;
          target.classList.remove('cursor-grab', 'touch-none');
        }}
        onPointerDown={(event: ThreeEvent<PointerEvent>) => {
          if (pour.getState().phase !== 'ready') return;
          event.stopPropagation();
          event.nativeEvent.preventDefault();
          (event.nativeEvent.target as HTMLElement).setPointerCapture(
            event.pointerId,
          );
          startY.current = event.clientY;
          pour.drag(0);
          listen();
        }}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
      >
        <sphereGeometry args={[4, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}
