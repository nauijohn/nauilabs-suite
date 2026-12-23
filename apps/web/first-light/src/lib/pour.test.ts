import { describe, expect, it } from 'vitest';
import { createPour, daylight, leverAngle, shownPressure } from './pour';

const poured = (grams: number) => {
  const pour = createPour();
  pour.drag(1);
  pour.release();
  while (pour.getState().phase === 'pouring' && pour.getState().grams < grams)
    pour.tick(16);
  return pour;
};

describe('pour store', () => {
  it('starts ready at grind 9 before dawn', () => {
    expect(createPour().getState()).toMatchObject({
      phase: 'ready',
      grind: 9,
      pull: 0,
      grams: 0,
      last: null,
      dawned: false,
    });
  });
  it('springs back when released too early', () => {
    const pour = createPour();
    pour.drag(0.2);
    pour.release();
    expect(pour.getState()).toMatchObject({
      phase: 'ready',
      pull: 0,
      last: null,
    });
  });
  it('springs back when cancelled', () => {
    const pour = createPour();
    pour.drag(0.9);
    pour.cancel();
    expect(pour.getState()).toMatchObject({ phase: 'ready', pull: 0 });
  });
  it('locks the grind while pouring', () => {
    const pour = poured(10);
    pour.setGrind(2);
    expect(pour.getState().grind).toBe(9);
  });
  it('does not jump ahead after a long gap', () => {
    const pour = poured(5);
    const before = pour.getState().grams;
    pour.tick(60_000);
    expect(pour.getState().grams - before).toBeLessThan(2);
  });
  it('finishes once, at 60 g', () => {
    const pour = poured(61);
    pour.take();
    expect(pour.getState()).toMatchObject({
      phase: 'done',
      grams: 60,
      previous: null,
      dawned: true,
    });
  });
  it('keeps the last two shots and stays in daylight', () => {
    const pour = poured(20);
    pour.take();
    pour.reset();
    expect(daylight(pour.getState())).toBe(1);
    pour.drag(1);
    pour.release();
    pour.tick(100);
    pour.take();
    expect(pour.getState().previous?.grams).toBeGreaterThanOrEqual(20);
  });
  it('raises the lever and reduces displayed pressure as coffee pours', () => {
    const pour = createPour();
    pour.drag(1);
    expect(leverAngle(pour.getState())).toBe(1.35);
    expect(shownPressure(pour.getState())).toBe(9);
    pour.release();
    const halfway = poured(30);
    expect(leverAngle(halfway.getState())).toBeLessThan(1.35);
    expect(shownPressure(halfway.getState())).toBeCloseTo(7.2, 1);
    const finished = poured(61);
    expect(leverAngle(finished.getState())).toBe(0);
    expect(shownPressure(finished.getState())).toBeCloseTo(5.4);
  });
  it('raises daylight to full at 30 g before the first finished shot', () => {
    expect(daylight(createPour().getState())).toBe(0);
    expect(daylight(poured(15).getState())).toBeCloseTo(0.5, 1);
    expect(daylight(poured(31).getState())).toBe(1);
  });
  it('returns the lever to the top when the glass is taken early', () => {
    const pour = poured(10);
    expect(leverAngle(pour.getState())).toBeGreaterThan(0);
    pour.take();
    expect(leverAngle(pour.getState())).toBe(0);
  });
  it('ignores a second take', () => {
    const pour = poured(20);
    pour.take();
    const last = pour.getState().last;
    pour.take();
    expect(pour.getState().last).toBe(last);
  });
  it('only creates a state object when something changes', () => {
    const pour = createPour();
    const state = pour.getState();
    pour.take();
    pour.tick(16);
    expect(pour.getState()).toBe(state);
  });
});
