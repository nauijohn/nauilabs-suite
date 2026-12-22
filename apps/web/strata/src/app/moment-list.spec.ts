import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { summary } from '../city/summary';
import { BOUNDS } from '../scene/camera';
import { MOMENTS } from './moment-list';

const PUBLIC = join(import.meta.dirname, '../../public');

describe('the moments', () => {
  it('are four to six, each with its own id', () => {
    expect(MOMENTS.length).toBeGreaterThanOrEqual(4);
    expect(MOMENTS.length).toBeLessThanOrEqual(6);
    expect(new Set(MOMENTS.map((moment) => moment.id)).size).toBe(MOMENTS.length);
  });

  it('run in order of time, inside the timeline, and end on the present', () => {
    const years = MOMENTS.map((moment) => moment.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    expect(years.filter((year) => year < summary.firstYear || year > summary.lastYear)).toEqual([]);
    expect(years.at(-1)).toBe(summary.lastYear);
  });

  it('use the year the city records for a building, so it is standing when the camera arrives', () => {
    const about = MOMENTS.filter((moment) => moment.landmark !== undefined);
    expect(about.length).toBeGreaterThan(0);
    expect(about.map((moment) => moment.year)).toEqual(about.map((moment) => summary.landmarks[moment.landmark!]?.year));
  });

  it('look at a place on the island, from above the ground', () => {
    const lost = MOMENTS.filter(
      ({ view }) =>
        view.target[0] < BOUNDS.west ||
        view.target[0] > BOUNDS.east ||
        view.target[1] < BOUNDS.south ||
        view.target[1] > BOUNDS.north ||
        view.polar < 0 ||
        view.polar > 82 ||
        view.distance < 250,
    );
    expect(lost).toEqual([]);
  });

  it('keep their pictures in the app, described and credited', () => {
    const pictures = MOMENTS.flatMap((moment) => (moment.image ? [moment.image] : []));
    expect(pictures.length).toBeGreaterThanOrEqual(MOMENTS.length - 1);
    expect(pictures.filter((image) => !image.src.startsWith('moments/') || !existsSync(join(PUBLIC, image.src)))).toEqual([]);
    expect(pictures.filter((image) => image.alt.trim() === '' || image.credit.trim() === '')).toEqual([]);
  });

  it('say one thing each, in a sentence', () => {
    expect(MOMENTS.filter((moment) => moment.caption.length < 40 || moment.caption.length > 260 || !moment.caption.endsWith('.'))).toEqual([]);
  });
});
