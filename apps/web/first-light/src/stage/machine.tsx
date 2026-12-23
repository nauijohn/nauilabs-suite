/* oxlint-disable react/immutability, react/refs -- three.js scene objects are imperative by design. */
import { useEffect, useMemo, useRef } from 'react';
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
} from 'three';
import { daylight, leverAngle, type PourStore } from '#lib/pour';
import { HOODS, type HoodId } from '#lib/hoods';

export function Machine({ pour, hood }: { pour: PourStore; hood: HoodId }) {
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
  useFrame(() => {
    const state = pour.getState();
    const light = daylight(state);
    if (lever.current) lever.current.rotation.z = leverAngle(state);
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
}: {
  model: Group;
  leverNode: Group;
  lever: React.RefObject<Group | null>;
}) {
  useEffect(() => {
    const pivot = lever.current;
    if (!pivot) return;
    model.updateMatrixWorld(true);
    pivot.attach(leverNode);
  }, [lever, leverNode, model]);
  return <group ref={lever} position={[-7.43, 45.35, 0]} />;
}
