import { useEffect, useSyncExternalStore } from 'react';

import type { Timeline, TimelineState } from './timeline-store';

/** The whole year on show. Re-renders once per year, not once per frame. */
export function useTimelineYear(timeline: Timeline): number {
  return useSyncExternalStore(timeline.subscribe, () => timeline.getState().year);
}

export function useTimelineMode(timeline: Timeline): TimelineState['mode'] {
  return useSyncExternalStore(timeline.subscribe, () => timeline.getState().mode);
}

/** Drives the timeline from the screen's own clock, and only while it is moving. */
export function useTimelineClock(timeline: Timeline): void {
  const moving = useTimelineMode(timeline) !== 'idle';
  useEffect(() => {
    if (!moving) return;
    let last = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      timeline.tick((now - last) / 1000);
      last = now;
      frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [timeline, moving]);
}
