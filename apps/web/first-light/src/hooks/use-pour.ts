import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPour, type PourState, type PourStore } from '#lib/pour';

const pagePour = createPour();

export function usePourState(pour: PourStore): PourState {
  const snapshot = useRef(pour.getState());
  const subscribe = useCallback(
    (notify: () => void) =>
      pour.subscribe(() => {
        const next = pour.getState();
        if (
          next.phase !== 'pouring' ||
          snapshot.current.phase !== 'pouring' ||
          next.grams - snapshot.current.grams >= 0.5
        ) {
          snapshot.current = next;
          notify();
        }
      }),
    [pour],
  );
  return useSyncExternalStore(subscribe, pour.getState, pour.getState);
}

export function usePour(pour: PourStore = pagePour): {
  state: PourState;
  pour: PourStore;
  pullWith(strength: 'gentle' | 'full'): void;
} {
  const state = usePourState(pour);
  const animation = useRef(0);
  const previous = useRef(0);

  useEffect(() => {
    if (state.phase !== 'pouring') return;
    const frame = (time: number) => {
      if (document.hidden) previous.current = 0;
      else {
        if (previous.current) pour.tick(time - previous.current);
        previous.current = time;
      }
      if (pour.getState().phase === 'pouring')
        animation.current = requestAnimationFrame(frame);
    };
    previous.current = 0;
    animation.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animation.current);
  }, [pour, state.phase]);

  const pullWith = useCallback(
    (strength: 'gentle' | 'full') => {
      const target = strength === 'gentle' ? 0.25 : 1;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        pour.drag(target);
        pour.release();
        return;
      }
      const start = performance.now();
      const swing = (time: number) => {
        pour.drag(target * Math.min(1, (time - start) / 500));
        if (time - start < 500) requestAnimationFrame(swing);
        else pour.release();
      };
      requestAnimationFrame(swing);
    },
    [pour],
  );

  return { state, pour, pullWith };
}
