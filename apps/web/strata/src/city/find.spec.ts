import { nearestBuilding } from './find';
import { buildIndex } from './mesh';

const square = (east: number, north: number) => [east - 5, north - 5, east + 5, north - 5, east + 5, north + 5, east - 5, north + 5];
const index = buildIndex({
  firstYear: 1719,
  lastYear: 2026,
  land: [],
  parks: [],
  buildings: [
    { year: 1900, animYear: 1900, height: 10, name: null, rings: [square(0, 0)] },
    { year: 1950, animYear: 1950, height: 10, name: null, rings: [square(100, 0)] },
    { year: 2000, animYear: 2000, height: 10, name: null, rings: [square(100, 200)] },
  ],
});

describe('nearestBuilding', () => {
  it('finds the building whose middle is closest to a place', () => {
    expect(nearestBuilding(index, 2, -3)).toBe(0);
    expect(nearestBuilding(index, 90, 20)).toBe(1);
    expect(nearestBuilding(index, 101, 199)).toBe(2);
  });

  it('finds nothing when the closest building is further off than asked', () => {
    expect(nearestBuilding(index, 60, 60)).toBeNull();
    expect(nearestBuilding(index, 60, 60, 200)).toBe(1);
  });

  it('finds nothing in a city with no buildings', () => {
    const empty = buildIndex({ firstYear: 1719, lastYear: 2026, land: [], parks: [], buildings: [] });
    expect(nearestBuilding(empty, 0, 0)).toBeNull();
  });
});
