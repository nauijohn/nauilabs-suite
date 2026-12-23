import { Component, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import type { PourStore } from '#lib/pour';
import type { HoodId } from '#lib/hoods';
import { Machine } from './machine';
import { CoffeeGlass } from './glass';
import {
  cameraBlend,
  horizontalOffset,
  viewFor,
  type ViewName,
} from './camera';

interface Props {
  pour: PourStore;
  view: ViewName;
  hood: HoodId;
  reducedMotion: boolean;
  onReady(): void;
  onError(): void;
}
class StageBoundary extends Component<
  { children: ReactNode; onError(): void },
  { failed: boolean }
> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch() {
    this.props.onError();
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

function CameraRig({
  view,
  reducedMotion,
}: {
  view: ViewName;
  reducedMotion: boolean;
}) {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const invalidate = useThree((state) => state.invalidate);
  const initialized = useRef(false);
  const transition = useRef<{
    start: number;
    from: [number, number, number];
    to: [number, number, number];
    target: [number, number, number];
  } | null>(null);
  useEffect(() => {
    const config = viewFor(view);
    const { a, e, distance: d, target } = config;
    const to: [number, number, number] = [
      target[0] + d * Math.sin(a) * Math.cos(e),
      target[1] + d * Math.sin(e),
      target[2] + d * Math.cos(a) * Math.cos(e),
    ];
    if (!initialized.current || reducedMotion) {
      camera.position.set(...to);
      camera.lookAt(...target);
      initialized.current = true;
    } else {
      transition.current = {
        start: performance.now(),
        from: camera.position.toArray(),
        to,
        target,
      };
    }
    camera.setViewOffset(
      size.width,
      size.height,
      horizontalOffset(view, size.width),
      0,
      size.width,
      size.height,
    );
    invalidate();
    return () => {
      transition.current = null;
    };
  }, [camera, invalidate, reducedMotion, size.height, size.width, view]);
  useFrame(() => {
    const move = transition.current;
    if (!move) return;
    const blend = cameraBlend(performance.now() - move.start, reducedMotion);
    camera.position.set(
      move.from[0] + (move.to[0] - move.from[0]) * blend,
      move.from[1] + (move.to[1] - move.from[1]) * blend,
      move.from[2] + (move.to[2] - move.from[2]) * blend,
    );
    camera.lookAt(...move.target);
    if (blend === 1) transition.current = null;
    else invalidate();
  });
  return null;
}

function SceneReady({ onReady }: { onReady(): void }) {
  useEffect(onReady, [onReady]);
  return null;
}

export default function Stage({
  pour,
  view,
  hood,
  reducedMotion,
  onReady,
  onError,
}: Props) {
  return (
    <StageBoundary onError={onError}>
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ fov: 26, near: 1, far: 1000 }}
        gl={{ antialias: true, alpha: true }}
        onCreated={({ gl }) => {
          gl.toneMapping = ACESFilmicToneMapping;
          gl.domElement.addEventListener('webglcontextlost', onError);
        }}
      >
        <Suspense fallback={null}>
          <CameraRig view={view} reducedMotion={reducedMotion} />
          <Machine pour={pour} hood={hood} reducedMotion={reducedMotion} />
          <CoffeeGlass pour={pour} reducedMotion={reducedMotion} />
          <SceneReady onReady={onReady} />
        </Suspense>
      </Canvas>
    </StageBoundary>
  );
}
