import {
  lazy,
  Suspense,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import type { PourStore } from '#lib/pour';
import type { HoodId } from '#lib/hoods';
import type { ViewName } from '../stage/camera';
import { supportsWebGL } from '#lib/webgl';
import { StillStage } from './still-stage';

const Stage = lazy(() => import('../stage/stage'));

export function StageSlot({
  pour,
  view = 'hero',
  hood = 'amber',
  reducedMotion = false,
}: {
  pour: PourStore;
  view?: ViewName;
  hood?: HoodId;
  reducedMotion?: boolean;
}) {
  const state = useSyncExternalStore(
    pour.subscribe,
    pour.getState,
    pour.getState,
  );
  const [load, setLoad] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!supportsWebGL()) return;
    const frame = requestAnimationFrame(() => setLoad(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (failed || !load) return <StillStage state={state} />;
  return (
    <Suspense fallback={<StillStage state={state} />}>
      <Stage
        pour={pour}
        view={view}
        hood={hood}
        reducedMotion={reducedMotion}
        onReady={() => undefined}
        onError={() => setFailed(true)}
      />
    </Suspense>
  );
}
