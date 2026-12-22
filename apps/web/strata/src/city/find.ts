import type { CityIndex } from './mesh';

/**
 * The building whose middle is closest to a place (metres east and north of
 * the origin), or null when none is within `within` metres. It reads every
 * building, so it is for a deliberate look-up, not for every pointer move.
 */
export function nearestBuilding(index: CityIndex, east: number, north: number, within = 60): number | null {
  let nearest: number | null = null;
  let best = within * within;
  for (let id = 0; id < index.count; id++) {
    const away = (index.centres[id * 2]! - east) ** 2 + (index.centres[id * 2 + 1]! - north) ** 2;
    if (away <= best) {
      best = away;
      nearest = id;
    }
  }
  return nearest;
}
