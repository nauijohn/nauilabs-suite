import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  CylinderGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  Vector2,
} from 'three';
import type { PourStore } from '#lib/pour';

const innerRadius = 2.9;
const espresso = new Color('#241007');
const lightEspresso = new Color('#713818');
const darkStream = new Color('#a25226');
const lightStream = new Color('#eb9f55');
export function CoffeeGlass({
  pour,
  reducedMotion,
}: {
  pour: PourStore;
  reducedMotion: boolean;
}) {
  const coffee = useRef<Mesh>(null);
  const crema = useRef<Mesh>(null);
  const streams = useRef<Group>(null);
  const geometry = useMemo(
    () =>
      new LatheGeometry(
        [
          [3.25, 0],
          [3.45, 0.25],
          [3.7, 3],
          [3.85, 5.4],
          [3.55, 5.4],
          [3.4, 3],
          [3.1, 0.7],
          [0, 0.7],
        ].map(([x, y]) => new Vector2(x, y)),
        64,
      ),
    [],
  );
  const coffeeGeometry = useMemo(
    () => new CylinderGeometry(innerRadius, innerRadius, 1, 48),
    [],
  );
  const streamGeometry = useMemo(
    () => new CylinderGeometry(0.13, 0.21, 1, 12),
    [],
  );
  const streamMaterial = useMemo(
    () =>
      new MeshStandardMaterial({
        color: '#542609',
        roughness: 0.3,
        emissiveIntensity: 0.75,
      }),
    [],
  );
  useFrame(() => {
    const state = pour.getState();
    const depth = state.grams / (Math.PI * innerRadius ** 2);
    if (coffee.current) {
      coffee.current.visible = depth > 0;
      coffee.current.scale.y = Math.max(0.001, depth);
      coffee.current.position.y = 0.7 + depth / 2;
      (coffee.current.material as MeshStandardMaterial).color
        .copy(espresso)
        .lerp(lightEspresso, state.grams / 60);
    }
    if (crema.current) {
      crema.current.visible = depth > 0;
      crema.current.position.y = 0.72 + depth;
    }
    streamMaterial.emissive
      .copy(darkStream)
      .lerp(lightStream, state.grams / 60);
    if (streams.current) {
      streams.current.visible = state.phase === 'pouring' && !reducedMotion;
      const bottom = 15.23 + 0.72 + depth;
      const length = 21.03 - bottom;
      streams.current.children.forEach((stream) => {
        stream.scale.y = length;
        stream.position.y = bottom - 15.23 + length / 2;
      });
    }
  });
  return (
    <group position={[-7.46, 15.23, 0]}>
      <mesh geometry={geometry} renderOrder={2}>
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.03}
          transparent
          opacity={0.14}
          depthWrite={false}
          side={2}
        />
      </mesh>
      <mesh ref={coffee} geometry={coffeeGeometry} visible={false}>
        <meshStandardMaterial color="#2a1208" roughness={0.25} />
      </mesh>
      <mesh
        ref={crema}
        geometry={coffeeGeometry}
        scale={[1.01, 0.12, 1.01]}
        visible={false}
      >
        <meshStandardMaterial color="#b97937" roughness={0.75} />
      </mesh>
      <group ref={streams} visible={false}>
        {[-2.43, 2.43].map((z) => (
          <mesh
            key={z}
            geometry={streamGeometry}
            material={streamMaterial}
            position={[0, 3, z]}
          />
        ))}
      </group>
    </group>
  );
}
