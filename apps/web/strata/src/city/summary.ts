import { eraOf } from './years';
import data from './summary.json';

/**
 * The facts about the packed city that the page needs before the city itself
 * arrives: how many buildings each year added, and where the landmarks are.
 * Written by scripts/pack-city.ts alongside the packed file.
 */
export type Summary = {
  /** The day the data was fetched from NYC Open Data, as YYYY-MM-DD. */
  fetched: string;
  firstYear: number;
  lastYear: number;
  total: number;
  noYear: number;
  noHeight: number;
  /** Recorded year → how many of today's buildings it added. */
  perYear: Record<string, number>;
  /** The buildings the moments point at: recorded year, height in metres, and where (metres from the origin). */
  landmarks: Record<string, { name: string; year: number; height: number; x: number; y: number }>;
};

export const summary: Summary = data;

/**
 * How many of today's buildings had been built by the end of `year`, by their
 * recorded years. Buildings with no recorded year join at the last year: that
 * is the only time they are known to stand.
 */
export function builtBy(s: Summary, year: number): number {
  let built = 0;
  for (const [recorded, count] of Object.entries(s.perYear)) if (Number(recorded) <= year) built += count;
  return year >= s.lastYear ? built + s.noYear : built;
}

/** Buildings per decade across the whole timeline, for the chart. Decades, because single years mostly show the rounding. */
export function decadeBars(s: Summary): Array<{ decade: number; count: number; era: number }> {
  const bars: Array<{ decade: number; count: number; era: number }> = [];
  const decadeOf = (year: number) => Math.floor(year / 10) * 10;
  for (let decade = decadeOf(s.firstYear); decade <= decadeOf(s.lastYear); decade += 10) {
    // A bar takes the colour of the era most of its decade falls in.
    bars.push({ decade, count: 0, era: eraOf(Math.max(decade + 5, 1)) });
  }
  for (const [recorded, count] of Object.entries(s.perYear)) {
    const bar = bars[(decadeOf(Number(recorded)) - bars[0]!.decade) / 10];
    if (bar) bar.count += count;
  }
  return bars;
}
