import {
  gramsPerSecond,
  MAX_GRAMS,
  MIN_PULL,
  PLAYBACK,
  pressureBar,
  type Shot,
} from './shot';

export type Phase = 'ready' | 'pulling' | 'pouring' | 'done';
export interface PourState {
  phase: Phase;
  grind: number;
  pull: number;
  grams: number;
  last: Shot | null;
  previous: Shot | null;
  dawned: boolean;
}
export interface PourStore {
  getState(): PourState;
  subscribe(listener: () => void): () => void;
  setGrind(grind: number): void;
  prepare(grind: number, pull: number): void;
  drag(pull: number): void;
  release(): void;
  cancel(): void;
  tick(ms: number): void;
  take(): void;
  reset(): void;
}

export function createPour(): PourStore {
  let state: PourState = {
    phase: 'ready',
    grind: 9,
    pull: 0,
    grams: 0,
    last: null,
    previous: null,
    dawned: false,
  };
  const listeners = new Set<() => void>();
  const update = (next: PourState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };
  const take = () => {
    if (state.phase !== 'pouring') return;
    const last = { grind: state.grind, pull: state.pull, grams: state.grams };
    update({
      ...state,
      phase: 'done',
      last,
      previous: state.last,
      dawned: true,
    });
  };
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setGrind(grind) {
      const next = Math.round(Math.min(11, Math.max(1, grind)));
      if (state.phase === 'ready' && next !== state.grind)
        update({ ...state, grind: next });
    },
    prepare(grind, pull) {
      if (state.phase === 'pulling' || state.phase === 'pouring') return;
      update({
        ...state,
        phase: 'ready',
        grind: Math.round(Math.min(11, Math.max(1, grind))),
        pull: Math.min(1, Math.max(0.25, pull)),
        grams: 0,
      });
    },
    drag(pull) {
      if (state.phase !== 'ready' && state.phase !== 'pulling') return;
      const next = Math.min(1, Math.max(0, pull));
      if (next !== state.pull || state.phase !== 'pulling')
        update({ ...state, phase: 'pulling', pull: next });
    },
    release() {
      if (state.phase !== 'pulling') return;
      if (state.pull < MIN_PULL) update({ ...state, phase: 'ready', pull: 0 });
      else update({ ...state, phase: 'pouring' });
    },
    cancel() {
      if (state.phase === 'pulling')
        update({ ...state, phase: 'ready', pull: 0 });
    },
    tick(ms) {
      if (state.phase !== 'pouring' || ms <= 0) return;
      const seconds = Math.min(ms, 100) / 1000;
      const grams = Math.min(
        MAX_GRAMS,
        state.grams + gramsPerSecond(state) * seconds * PLAYBACK,
      );
      update({ ...state, grams });
      if (grams === MAX_GRAMS) take();
    },
    take,
    reset() {
      if (state.phase === 'done')
        update({ ...state, phase: 'ready', pull: 0, grams: 0 });
    },
  };
}

export function leverAngle(state: PourState): number {
  if (state.phase === 'ready' || state.phase === 'done') return 0;
  if (state.phase === 'pulling') return state.pull * 1.35;
  return Math.max(0, 1 - state.grams / MAX_GRAMS) * state.pull * 1.35;
}

export function daylight(state: PourState): number {
  return state.dawned ? 1 : Math.min(1, state.grams / 30);
}

export function sceneDaylight(
  state: PourState,
  reducedMotion: boolean,
): number {
  return reducedMotion ? Number(state.dawned) : daylight(state);
}

export function shownPressure(state: PourState): number {
  const start = pressureBar(state.pull);
  const progress =
    state.phase === 'pouring' || state.phase === 'done'
      ? state.grams / MAX_GRAMS
      : 0;
  return start * (1 - 0.4 * progress);
}
