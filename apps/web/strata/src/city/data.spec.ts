import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { unpackCity } from './format';
import { builtBy, summary } from './summary';

/** The committed city, as the browser will fetch it. */
const city = unpackCity(new Uint8Array(readFileSync(join(import.meta.dirname, '../../public/city/manhattan.bin'))));

describe('the committed city', () => {
  it('holds exactly the buildings its summary counts', () => {
    expect(city.buildings.length).toBe(summary.total);
    expect(city.buildings.filter((building) => building.year === 0).length).toBe(summary.noYear);
    expect(city.buildings.filter((building) => building.height === 0).length).toBe(summary.noHeight);
    expect(builtBy(summary, summary.lastYear)).toBe(summary.total);
  });

  it('is Manhattan: tens of thousands of buildings, the oldest from 1719', () => {
    expect(city.buildings.length).toBeGreaterThan(40_000);
    expect(city.firstYear).toBe(1719);
    expect(city.firstYear).toBe(summary.firstYear);
    expect(city.lastYear).toBe(summary.lastYear);
    expect(city.land.length).toBeGreaterThan(0);
    expect(city.parks.length).toBeGreaterThan(100);
  });

  it('has only outlines that can be drawn, and years inside the timeline', () => {
    const rings = city.buildings.flatMap((building) => building.rings);
    expect(rings.filter((ring) => ring.length < 6)).toEqual([]);
    expect(city.buildings.filter((b) => b.animYear < city.firstYear || b.animYear > city.lastYear)).toEqual([]);
    // A dated building rises within five years of its recorded year; an undated one waits for the present.
    expect(city.buildings.filter((b) => Math.abs(b.animYear - (b.year || city.lastYear)) > 5)).toEqual([]);
  });

  it('knows where each landmark the moments use stands', () => {
    expect(summary.landmarks['empire-state']).toMatchObject({ year: 1931 });
    for (const landmark of Object.values(summary.landmarks)) {
      expect(landmark.height).toBeGreaterThan(0);
      expect(Math.abs(landmark.x)).toBeLessThan(8_000);
      expect(Math.abs(landmark.y)).toBeLessThan(12_000);
    }
  });
});
