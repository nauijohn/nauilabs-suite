import type { City } from '../city/format';
import { buildIndex } from '../city/mesh';
import { cardFor } from './wording';

const ring = [0, 0, 10, 0, 10, 10];
const city: City = {
  firstYear: 1719,
  lastYear: 2026,
  land: [],
  parks: [],
  buildings: [
    { year: 1931, animYear: 1931, height: 377.6, name: 'Empire State Building', rings: [ring] },
    { year: 2014, animYear: 2014, height: 12.2, name: null, rings: [ring] },
    { year: 0, animYear: 2026, height: 30, name: null, rings: [ring] },
    { year: 1910, animYear: 1907, height: 0, name: null, rings: [ring] },
  ],
};
const index = buildIndex(city);

describe('cardFor', () => {
  it('gives a named building its name, and marks a year from before 2002 as approximate', () => {
    expect(cardFor(index, 0)).toEqual({ title: 'Empire State Building', year: 'Built 1931 approx.', height: '378 m (1,239 ft) tall' });
  });

  it('states a recent year plainly, and calls a building with no name a building', () => {
    expect(cardFor(index, 1)).toEqual({ title: 'Building', year: 'Built 2014', height: '12 m (40 ft) tall' });
  });

  it('says when the city records no year', () => {
    expect(cardFor(index, 2)?.year).toBe('Year not recorded');
  });

  it('says when the city records no height, and never shows the animation year as the year built', () => {
    expect(cardFor(index, 3)).toEqual({ title: 'Building', year: 'Built 1910 approx.', height: 'Height not recorded' });
  });

  it('has nothing to say about a building that is not there', () => {
    expect(cardFor(index, 99)).toBeNull();
    expect(cardFor(index, -1)).toBeNull();
  });
});
