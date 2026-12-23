import { Component, Suspense, useEffect, useRef, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ACESFilmicToneMapping } from 'three';
import type { PourStore } from '#lib/pour';
import { daylight } from '#lib/pour';
import type { HoodId } from '#lib/hoods';
import { Machine } from './machine';
import { CoffeeGlass } from './glass';
import { viewFor, type ViewName } from './camera';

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
  useEffect(() => {
    const config = viewFor(view, size.width / size.height);
    const { a, e, distance: d, target } = config;
    camera.position.set(
      target[0] + d * Math.sin(a) * Math.cos(e),
      target[1] + d * Math.sin(e),
      target[2] + d * Math.cos(a) * Math.cos(e),
    );
    camera.lookAt(...target);
    camera.clearViewOffset();
    if (view === 'hero')
      camera.setViewOffset(
        size.width,
        size.height,
        size.width / size.height < 1 ? 0 : -size.width * 0.2,
        size.width / size.height < 1 ? -size.height * 0.02 : 0,
        size.width,
        size.height,
      );
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, invalidate, reducedMotion, size.height, size.width, view]);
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
  const day = useRef<HTMLDivElement>(null);
  useEffect(
    () =>
      pour.subscribe(() => {
        if (day.current)
          day.current.style.opacity = String(
            reducedMotion
              ? pour.getState().dawned
                ? 1
                : 0
              : daylight(pour.getState()),
          );
      }),
    [pour, reducedMotion],
  );
  return (
    <div className="relative size-full" aria-hidden="true">
      <div className="absolute inset-0 bg-gradient-to-b from-dawn-deep via-dawn-mid to-dawn-horizon" />
      <div
        ref={day}
        className="absolute inset-0 bg-gradient-to-b from-day-high via-day-mid to-day-horizon opacity-0"
      />
      <StageBoundary onError={onError}>
        <Canvas
          frameloop="demand"
          dpr={[1, 2]}
          camera={{ fov: 26, near: 1, far: 1000 }}
          gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => {
            gl.toneMapping = ACESFilmicToneMapping;
            gl.domElement.addEventListener('webglcontextlost', onError);
            onReady();
          }}
        >
          <Suspense fallback={null}>
            <CameraRig view={view} reducedMotion={reducedMotion} />
            <Machine pour={pour} hood={hood} reducedMotion={reducedMotion} />
            <CoffeeGlass pour={pour} reducedMotion={reducedMotion} />
          </Suspense>
        </Canvas>
      </StageBoundary>
    </div>
  );
}
