/**
 * The year the page is showing, and whether it is moving by itself.
 *
 * `position` is the exact point on the timeline, fractions included, which is
 * what the scene follows so buildings rise smoothly. `year` is the whole year
 * everything else reads. Time only moves when `tick` is called, so the rules
 * here can be tested without a clock.
 */
export type TimelineState = { position: number; year: number; mode: 'idle' | 'playing' | 'intro' };

export type Timeline = {
  getState(): TimelineState;
  subscribe(listener: () => void): () => void;
  /** Go to a year: clamped to the range, rounded, and it stops play and the arrival. */
  seek(year: number): void;
  /** Move by whole years from the current one. */
  step(delta: number): void;
  /** Run to the present. Pressed at the present, it starts again from the first year. */
  play(): void;
  pause(): void;
  /** The arrival: from 1800 to the present, once. */
  startIntro(): void;
  /** Advance by this many seconds while playing or arriving. */
  tick(seconds: number): void;
  /** Whether the year has ever changed or been set moving since the page opened, by anyone. */
  hasMoved(): boolean;
};

/** How long play takes to cross the whole timeline. */
export const PLAY_SECONDS = 60;
/** Where the arrival starts: before 1800 there is too little to watch. */
export const INTRO_FROM = 1800;
export const INTRO_SECONDS = 20;
/** The longest step one tick may take: a tab that was hidden comes back with one huge gap. */
const MAX_TICK_SECONDS = 0.1;

export function createTimeline(options: { firstYear: number; lastYear: number; start: number }): Timeline {
  const { firstYear, lastYear } = options;
  const listeners = new Set<() => void>();
  const clamp = (year: number) => Math.min(lastYear, Math.max(firstYear, year));
  let state: TimelineState = { position: clamp(options.start), year: Math.floor(clamp(options.start)), mode: 'idle' };
  /** Years per second while moving. */
  let pace = 0;
  let moved = false;

  const set = (position: number, mode: TimelineState['mode']) => {
    if (position === state.position && mode === state.mode) return;
    moved = true;
    state = { position, year: Math.floor(position), mode };
    for (const listener of listeners) listener();
  };

  const seek = (year: number) => {
    if (Number.isNaN(year)) return;
    set(clamp(Math.round(year)), 'idle');
  };

  return {
    getState: () => state,
    hasMoved: () => moved,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    seek,
    step: (delta) => seek(state.year + delta),
    play() {
      pace = (lastYear - firstYear) / PLAY_SECONDS;
      set(state.position >= lastYear ? firstYear : state.position, 'playing');
    },
    pause() {
      // Rest on a whole year: the slider and the count only know whole years.
      if (state.mode !== 'idle') set(state.year, 'idle');
    },
    startIntro() {
      const from = clamp(INTRO_FROM);
      pace = (lastYear - from) / INTRO_SECONDS;
      set(from, 'intro');
    },
    tick(seconds) {
      if (state.mode === 'idle') return;
      const next = state.position + pace * Math.min(Math.max(seconds, 0), MAX_TICK_SECONDS);
      if (next >= lastYear) set(lastYear, 'idle');
      else set(next, state.mode);
    },
  };
}
