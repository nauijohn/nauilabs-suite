import { type City, packCity, unpackCity } from './format';

const city: City = {
  firstYear: 1719,
  lastYear: 2026,
  land: [[[-500, -900.5, 400, -900.5, 400, 1200, -500, 1200]]],
  parks: [[[0, 0, 80.2, 0, 80.2, 300.7, 0, 300.7]]],
  buildings: [
    { year: 1931, animYear: 1931, height: 381, name: 'Empire State Building', rings: [[10, 10, 60, 10, 60, 40, 10, 40]] },
    // A courtyard: an outer ring and a hole.
    {
      year: 1910,
      animYear: 1907,
      height: 21.3,
      name: null,
      rings: [
        [-120.4, -30, -80, -30, -80, 10.1, -120.4, 10.1],
        [-110, -20, -90, -20, -90, 0, -110, 0],
      ],
    },
    { year: 0, animYear: 2026, height: 12, name: null, rings: [[200, 200, 210, 200, 205, 209.9]] },
    { year: 1766, animYear: 1766, height: 0, name: 'Saint Paul’s Chapel – Trinité', rings: [[-3, -3, 3, -3, 3, 3]] },
  ],
};

describe('the packed city file', () => {
  it('comes back as it went in, to the nearest tenth of a metre', () => {
    const back = unpackCity(packCity(city));

    expect(back.firstYear).toBe(1719);
    expect(back.lastYear).toBe(2026);
    expect(back.buildings.map(({ rings: _rings, ...facts }) => facts)).toEqual(
      city.buildings.map(({ rings: _rings, ...facts }) => facts),
    );
    const shapes = (c: City) => [c.land, c.parks, c.buildings.map((b) => b.rings)];
    const [got, want] = [shapes(back).flat(4), shapes(city).flat(4)];
    expect(got).toHaveLength(want.length);
    got.forEach((value, i) => expect(Math.abs(value - want[i]!)).toBeLessThanOrEqual(0.05));
    expect(back.buildings[1]!.rings.map((ring) => ring.length)).toEqual([8, 8]);
  });

  it('is much smaller than the same city as JSON', () => {
    expect(packCity(city).length).toBeLessThan(JSON.stringify(city).length / 2);
  });

  it('refuses a file that is not a city', () => {
    expect(() => unpackCity(new TextEncoder().encode('<!doctype html>'))).toThrow('Not a Strata city file');
  });

  it('refuses a city file from a version it does not know', () => {
    const bytes = packCity(city);
    bytes[4] = 99;
    expect(() => unpackCity(bytes)).toThrow('Not a Strata city file');
  });

  it('refuses a file that stops halfway', () => {
    const bytes = packCity(city);
    expect(() => unpackCity(bytes.slice(0, bytes.length - 12))).toThrow('Not a Strata city file');
  });
});
