import { useMemo, useSyncExternalStore } from 'react';
import type { SimulationController } from '../controller/simulation-controller';

export function useSimulation(controller: SimulationController) {
  const snapshot = useSyncExternalStore(
    controller.subscribe,
    controller.getSnapshot,
    controller.getSnapshot,
  );
  const actions = useMemo(
    () => ({
      dispatch: controller.dispatch,
      pause: controller.pause,
      resume: controller.resume,
      reset: controller.reset,
      startChallenge: controller.startChallenge,
      startFreePlay: controller.startFreePlay,
    }),
    [controller],
  );
  return { snapshot, actions };
}
