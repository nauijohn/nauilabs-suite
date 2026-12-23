import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { sceneDaylight, type PourStore } from '#lib/pour';
import { usePourState } from '#hooks/use-pour';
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
  const state = usePourState(pour);
  const [load, setLoad] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const onError = useCallback(() => setFailed(true), []);
  const daylightLayer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!supportsWebGL()) return;
    const frame = requestAnimationFrame(() => setLoad(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    const update = () => {
      if (daylightLayer.current)
        daylightLayer.current.style.opacity = String(
          sceneDaylight(pour.getState(), reducedMotion),
        );
    };
    update();
    return pour.subscribe(update);
  }, [pour, reducedMotion]);

  return (
    <div className="relative size-full" aria-hidden="true">
      <div className="absolute inset-0 flex flex-col">
        <div className="h-(--scene-top) bg-dawn-deep" />
        <div className="flex-1 bg-linear-to-b from-dawn-deep via-dawn-mid to-dawn-horizon" />
        <div className="h-(--scene-bottom) bg-dawn-horizon" />
      </div>
      <div
        ref={daylightLayer}
        className="absolute inset-0 flex flex-col opacity-0"
      >
        <div className="h-(--scene-top) bg-day-high" />
        <div className="flex-1 bg-linear-to-b from-day-high via-day-mid to-day-horizon" />
        <div className="h-(--scene-bottom) bg-day-horizon" />
      </div>
      <div className="absolute inset-x-0 top-(--scene-top) bottom-(--scene-bottom) overflow-hidden">
        {load && !failed && (
          <Suspense fallback={null}>
            <Stage
              pour={pour}
              view={view}
              hood={hood}
              reducedMotion={reducedMotion}
              onReady={onReady}
              onError={onError}
            />
          </Suspense>
        )}
        {(!ready || failed) && (
          <StillStage state={state} view={view} reducedMotion={reducedMotion} />
        )}
      </div>
    </div>
  );
}
