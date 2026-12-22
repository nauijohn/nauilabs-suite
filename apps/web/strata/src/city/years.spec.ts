import { animationYear, eraOf, ERAS, isApproximate, UNKNOWN_ERA } from './years';

const bounds = { firstYear: 1719, lastYear: 2026 };

describe('animationYear', () => {
  it('holds a building with no recorded year back until the present', () => {
    expect(animationYear({ year: 0, named: false, bin: 7 }, bounds)).toBe(2026);
  });

  it('leaves a year alone when it is recent, not a multiple of five, or belongs to a named building', () => {
    expect(animationYear({ year: 2005, named: false, bin: 7 }, bounds)).toBe(2005);
    expect(animationYear({ year: 1913, named: false, bin: 7 }, bounds)).toBe(1913);
    expect(animationYear({ year: 1930, named: true, bin: 7 }, bounds)).toBe(1930);
  });

  it('spreads a rounded old year over the ten years around it', () => {
    const years = new Set<number>();
    for (let bin = 1; bin <= 1000; bin++) years.add(animationYear({ year: 1910, named: false, bin }, bounds));

    expect([...years].sort()).toEqual([1905, 1906, 1907, 1908, 1909, 1910, 1911, 1912, 1913, 1914]);
  });

  it('gives the same building the same year every time', () => {
    const once = animationYear({ year: 1900, named: false, bin: 1012345 }, bounds);
    expect(animationYear({ year: 1900, named: false, bin: 1012345 }, bounds)).toBe(once);
  });

  it('never leaves the timeline', () => {
    for (let bin = 1; bin <= 200; bin++) {
      expect(animationYear({ year: 1720, named: false, bin }, bounds)).toBeGreaterThanOrEqual(1719);
      expect(animationYear({ year: 2000, named: false, bin }, { firstYear: 1719, lastYear: 2001 })).toBeLessThanOrEqual(2001);
    }
  });
});

describe('eraOf', () => {
  it('puts a year in the band it falls in', () => {
    expect(eraOf(1719)).toBe(0);
    expect(eraOf(1849)).toBe(0);
    expect(eraOf(1850)).toBe(1);
    expect(eraOf(1919)).toBe(2);
    expect(eraOf(1945)).toBe(3);
    expect(eraOf(1979)).toBe(4);
    expect(eraOf(1999)).toBe(5);
    expect(eraOf(2026)).toBe(6);
  });

  it('keeps buildings with no year apart', () => {
    expect(eraOf(0)).toBe(UNKNOWN_ERA);
    expect(UNKNOWN_ERA).toBe(ERAS.length);
  });

  it('labels every band', () => {
    expect(ERAS.map((era) => era.label)).toEqual([
      'Before 1850',
      '1850–1899',
      '1900–1919',
      '1920–1945',
      '1946–1979',
      '1980–1999',
      '2000–today',
    ]);
  });
});

describe('isApproximate', () => {
  it('is true for recorded years before 2002, which come from tax records', () => {
    expect(isApproximate(2001)).toBe(true);
    expect(isApproximate(2002)).toBe(false);
    expect(isApproximate(0)).toBe(false);
  });
});
