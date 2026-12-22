import { createTimeline, INTRO_FROM, INTRO_SECONDS, PLAY_SECONDS } from './timeline-store';

const make = (start = 2026) => createTimeline({ firstYear: 1719, lastYear: 2026, start });
/** Runs the clock in frames of a sixtieth of a second. */
const run = (timeline: ReturnType<typeof make>, seconds: number) => {
  for (let frame = 0; frame < Math.round(seconds * 60); frame++) timeline.tick(1 / 60);
};

describe('the timeline', () => {
  it('opens on the year it is given, at rest', () => {
    expect(make(1931).getState()).toEqual({ position: 1931, year: 1931, mode: 'idle' });
  });

  it('seeks to whole years inside its range', () => {
    const timeline = make();
    timeline.seek(1930.6);
    expect(timeline.getState().year).toBe(1931);
    timeline.seek(1200);
    expect(timeline.getState().year).toBe(1719);
    timeline.seek(3000);
    expect(timeline.getState().year).toBe(2026);
    timeline.seek(Number.NaN);
    expect(timeline.getState().year).toBe(2026);
  });

  it('steps by years and stays put at either end', () => {
    const timeline = make(1720);
    timeline.step(-1);
    timeline.step(-1);
    timeline.step(-10);
    expect(timeline.getState().year).toBe(1719);
    timeline.seek(2020);
    timeline.step(10);
    timeline.step(1);
    expect(timeline.getState().year).toBe(2026);
  });

  it('plays to the present at an even pace, then rests', () => {
    const timeline = make(1719);
    timeline.play();
    expect(timeline.getState().mode).toBe('playing');
    run(timeline, PLAY_SECONDS / 2);
    expect(timeline.getState().year).toBeGreaterThan(1868);
    expect(timeline.getState().year).toBeLessThan(1877);
    run(timeline, PLAY_SECONDS / 2 + 0.5);
    expect(timeline.getState()).toEqual({ position: 2026, year: 2026, mode: 'idle' });
  });

  it('starts over from the first year when play is pressed at the present', () => {
    const timeline = make(2026);
    timeline.play();
    expect(timeline.getState()).toEqual({ position: 1719, year: 1719, mode: 'playing' });
  });

  it('pauses where it is', () => {
    const timeline = make(1900);
    timeline.play();
    run(timeline, 2);
    timeline.pause();
    const paused = timeline.getState();
    run(timeline, 2);
    expect(timeline.getState()).toEqual(paused);
    expect(paused.mode).toBe('idle');
    expect(Number.isInteger(paused.position)).toBe(true);
  });

  it('does not leap ahead after a long gap between frames, as when a hidden tab comes back', () => {
    const timeline = make(1900);
    timeline.play();
    timeline.tick(30);
    expect(timeline.getState().position - 1900).toBeCloseTo(((2026 - 1719) / PLAY_SECONDS) * 0.1, 5);
  });

  it('runs the arrival from 1800 to the present in twenty seconds', () => {
    const timeline = make(2026);
    timeline.startIntro();
    expect(timeline.getState()).toEqual({ position: INTRO_FROM, year: 1800, mode: 'intro' });
    run(timeline, INTRO_SECONDS / 2);
    expect(timeline.getState().year).toBeGreaterThan(1905);
    expect(timeline.getState().year).toBeLessThan(1920);
    run(timeline, INTRO_SECONDS / 2 + 0.5);
    expect(timeline.getState()).toEqual({ position: 2026, year: 2026, mode: 'idle' });
  });

  it('gives the arrival up the moment someone seeks', () => {
    const timeline = make(2026);
    timeline.startIntro();
    run(timeline, 1);
    timeline.seek(1931);
    run(timeline, 1);
    expect(timeline.getState()).toEqual({ position: 1931, year: 1931, mode: 'idle' });
  });

  it('holds still while at rest', () => {
    const timeline = make(1931);
    run(timeline, 5);
    expect(timeline.getState().position).toBe(1931);
  });

  it('tells its listeners when something changes, and only then', () => {
    const timeline = make(1931);
    const heard = vi.fn<() => void>();
    const stop = timeline.subscribe(heard);
    timeline.seek(1931);
    timeline.tick(1);
    timeline.pause();
    expect(heard).not.toHaveBeenCalled();
    timeline.seek(1932);
    expect(heard).toHaveBeenCalledTimes(1);
    stop();
    timeline.seek(1940);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('hands back the same state object until something changes', () => {
    const timeline = make(1931);
    expect(timeline.getState()).toBe(timeline.getState());
  });

  describe('whether it has been moved', () => {
    it('has not been, when it is new', () => {
      expect(make().hasMoved()).toBe(false);
    });

    it('has not been by a seek to the year already on show', () => {
      const timeline = make(1931);
      timeline.seek(1931);
      expect(timeline.hasMoved()).toBe(false);
    });

    it('has been once the year changes, and stays so when the year is put back', () => {
      const timeline = make();
      timeline.seek(1900);
      expect(timeline.hasMoved()).toBe(true);
      timeline.seek(2026);
      expect(timeline.hasMoved()).toBe(true);
    });

    it('has been once play is pressed', () => {
      const timeline = make(1931);
      timeline.play();
      expect(timeline.hasMoved()).toBe(true);
    });
  });
});
