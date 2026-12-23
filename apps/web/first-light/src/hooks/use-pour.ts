import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPour, type PourState, type PourStore } from '#lib/pour';

const pagePour = createPour();

export function usePour(pour: PourStore = pagePour): {
  state: PourState;
  pour: PourStore;
  pullWith(strength: 'gentle' | 'full'): void;
} {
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
  const state = useSyncExternalStore(subscribe, pour.getState, pour.getState);
  const animation = useRef(0);
  const previous = useRef(0);
  const lastNotify = useRef(0);

  useEffect(() => {
    if (state.phase !== 'pouring' || document.hidden) return;
    const frame = (time: number) => {
      if (document.hidden) return;
      if (previous.current) {
        pour.tick(time - previous.current);
        if (time - lastNotify.current >= 100) {
          snapshot.current = pour.getState();
          lastNotify.current = time;
        }
      }
      previous.current = time;
      if (pour.getState().phase === 'pouring')
        animation.current = requestAnimationFrame(frame);
    };
    previous.current = 0;
    animation.current = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(animation.current);
  }, [pour, state.phase]);

  useEffect(() => {
    const visibility = () => {
      previous.current = 0;
      if (!document.hidden && pour.getState().phase === 'pouring') {
        snapshot.current = { ...pour.getState() };
        animation.current = requestAnimationFrame(function frame(time) {
          if (document.hidden) return;
          if (previous.current) pour.tick(time - previous.current);
          previous.current = time;
          if (pour.getState().phase === 'pouring')
            animation.current = requestAnimationFrame(frame);
        });
      }
    };
    document.addEventListener('visibilitychange', visibility);
    return () => document.removeEventListener('visibilitychange', visibility);
  }, [pour]);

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
