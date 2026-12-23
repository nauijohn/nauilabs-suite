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
export function CoffeeGlass({
  pour,
  reducedMotion,
}: {
  pour: PourStore;
  reducedMotion: boolean;
}) {
  const group = useRef<Group>(null);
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
    () => new CylinderGeometry(0.13, 0.18, 1, 12),
    [],
  );
  useFrame(() => {
    const state = pour.getState();
    const depth = state.grams / (Math.PI * innerRadius ** 2);
    if (group.current)
      group.current.position.x = state.phase === 'ready' ? -15 : -7.46;
    if (coffee.current) {
      coffee.current.scale.y = Math.max(0.001, depth);
      coffee.current.position.y = 0.7 + depth / 2;
      (coffee.current.material as MeshStandardMaterial).color.copy(
        new Color('#241007').lerp(
          new Color('#713818'),
          Math.min(1, state.grams / 60),
        ),
      );
    }
    if (crema.current) crema.current.position.y = 0.72 + depth;
    if (streams.current) {
      streams.current.visible = state.phase === 'pouring' && !reducedMotion;
      const bottom = 15.23 + 0.72 + depth;
      const length = Math.max(0.01, 21.03 - bottom);
      streams.current.children.forEach((stream) => {
        stream.scale.y = length;
        stream.position.y = bottom + length / 2;
      });
    }
  });
  return (
    <group ref={group} position={[-15, 15.23, 0]}>
      <mesh geometry={geometry} renderOrder={2}>
        <meshPhysicalMaterial
          color="#ffffff"
          roughness={0.03}
          transparent
          opacity={0.22}
          depthWrite={false}
          side={2}
        />
      </mesh>
      <mesh ref={coffee} geometry={coffeeGeometry}>
        <meshStandardMaterial color="#2a1208" roughness={0.25} />
      </mesh>
      <mesh ref={crema} geometry={coffeeGeometry} scale={[1.01, 0.12, 1.01]}>
        <meshStandardMaterial color="#b97937" roughness={0.75} />
      </mesh>
      <group ref={streams}>
        {[-2.43, 2.43].map((z) => (
          <mesh key={z} geometry={streamGeometry} position={[0, 3, z]}>
            <meshStandardMaterial color="#321409" roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
