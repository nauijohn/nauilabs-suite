import { builtBy, decadeBars, type Summary } from './summary';

const summary: Summary = {
  fetched: '2026-12-22',
  firstYear: 1719,
  lastYear: 2026,
  total: 12,
  noYear: 2,
  noHeight: 1,
  perYear: { '1719': 1, '1848': 1, '1851': 2, '1910': 3, '1915': 1, '2026': 2 },
  landmarks: {},
};

describe('builtBy', () => {
  it('counts the buildings recorded up to and including a year', () => {
    expect(builtBy(summary, 1700)).toBe(0);
    expect(builtBy(summary, 1719)).toBe(1);
    expect(builtBy(summary, 1850)).toBe(2);
    expect(builtBy(summary, 1910)).toBe(7);
    expect(builtBy(summary, 2025)).toBe(8);
  });

  it('adds the buildings with no recorded year only at the present, when they are known to stand', () => {
    expect(builtBy(summary, 2026)).toBe(12);
    expect(builtBy(summary, 2040)).toBe(12);
  });
});

describe('decadeBars', () => {
  it('has one bar for every decade of the timeline, empty ones included, coloured by era', () => {
    const bars = decadeBars(summary);

    expect(bars[0]).toEqual({ decade: 1710, count: 1, era: 0 });
    expect(bars.at(-1)).toEqual({ decade: 2020, count: 2, era: 6 });
    expect(bars).toHaveLength(32);
    expect(bars.find((bar) => bar.decade === 1840)).toEqual({ decade: 1840, count: 1, era: 0 });
    expect(bars.find((bar) => bar.decade === 1850)).toEqual({ decade: 1850, count: 2, era: 1 });
    expect(bars.find((bar) => bar.decade === 1910)).toEqual({ decade: 1910, count: 4, era: 2 });
    expect(bars.find((bar) => bar.decade === 1760)).toEqual({ decade: 1760, count: 0, era: 0 });
  });
});
