import { describe, expect, it } from 'vitest';
import { extraction, gramsPerSecond, taste } from './shot';

describe('coffee model', () => {
  it('matches the study range and peaks part way through the grind range', () => {
    for (let grind = 1; grind <= 5; grind += 1) {
      const percent = extraction({ grind, pull: 0.4, grams: 40 });
      expect(percent).toBeGreaterThanOrEqual(20);
      expect(percent).toBeLessThanOrEqual(23);
    }
    const at = (grind: number) => extraction({ grind, pull: 0.4, grams: 40 });
    expect(at(3)).toBeGreaterThan(at(1));
    expect(at(3)).toBeGreaterThan(at(5));
  });

  it('pours finer grinds more slowly', () => {
    expect(gramsPerSecond({ grind: 2, pull: 1 })).toBeLessThan(
      gramsPerSecond({ grind: 9, pull: 1 }),
    );
  });

  it.each([
    [{ grind: 9, pull: 1, grams: 30 }, 'sour'],
    [{ grind: 4, pull: 1, grams: 36 }, 'balanced'],
    [{ grind: 4, pull: 1, grams: 60 }, 'bitter'],
    [{ grind: 1, pull: 1, grams: 36 }, 'uneven'],
    [{ grind: 1, pull: 0.25, grams: 36 }, 'balanced'],
  ] as const)('classifies %o as %s', (shot, expected) => {
    expect(taste(shot)).toBe(expected);
  });
});
