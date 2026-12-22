import type { CityIndex } from '../city/mesh';
import { isApproximate } from '../city/years';

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const FEET_PER_METRE = 1 / 0.3048;

export type Card = { title: string; year: string; height: string };

/**
 * What the city records about one building, in the page's words. Only
 * recorded facts: the year here is the recorded one, never the year the
 * building rises in the animation. Null when there is no such building.
 */
export function cardFor(index: CityIndex, id: number): Card | null {
  if (!Number.isInteger(id) || id < 0 || id >= index.count) return null;
  const year = index.years[id]!;
  const height = index.heights[id]!;
  return {
    title: index.names[id] ?? 'Building',
    year: year === 0 ? 'Year not recorded' : `Built ${year}${isApproximate(year) ? ' approx.' : ''}`,
    height: height === 0 ? 'Height not recorded' : `${whole.format(height)} m (${whole.format(height * FEET_PER_METRE)} ft) tall`,
  };
}
