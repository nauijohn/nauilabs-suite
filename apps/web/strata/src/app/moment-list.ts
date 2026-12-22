import { builtBy, summary } from '../city/summary';
import { type CameraView, HOME } from '../scene/camera';

/**
 * A place in the city's history to jump to: a year and a view together, with
 * one sentence and, where there is one, a picture from the time.
 */
export type Moment = {
  id: string;
  /** What the button says, after the year. */
  label: string;
  year: number;
  caption: string;
  view: CameraView;
  /** A key into the summary's landmarks, when the moment is about one building: its card opens and it lights up. */
  landmark?: string;
  /** A picture from the time, kept in `public/`. The present has none: the model is its picture. */
  image?: { src: string; alt: string; credit: string; width: number; height: number };
};

const count = new Intl.NumberFormat('en-US');

/** The recorded year of a landmark: a moment about a building happens when the city's records say it was built, so it is standing when the camera arrives. */
const built = (landmark: string): number => summary.landmarks[landmark]?.year ?? summary.lastYear;

export const MOMENTS: ReadonlyArray<Moment> = [
  {
    id: 'grid',
    label: 'The street grid',
    year: 1811,
    caption: `The Commissioners’ Plan of 1811 laid a grid of 12 avenues and 155 streets over the island, from Houston Street to 155th Street. By the city’s records, only ${count.format(builtBy(summary, 1811))} of the buildings standing today had been built.`,
    view: { target: [-1000, -2300], distance: 17000, azimuth: 29, polar: 42 },
    image: {
      src: 'moments/grid.webp',
      alt: 'The commissioners’ map of 1811: Manhattan lying on its side, ruled into a grid of streets.',
      credit: 'William Bridges, 1811. Library of Congress.',
      width: 640,
      height: 181,
    },
  },
  {
    id: 'flatiron',
    label: 'Flatiron Building',
    year: built('flatiron'),
    caption: 'The Flatiron Building was finished in 1902. The city’s records say 1903, so that is the year it rises here.',
    view: { target: [-1658, -4326], distance: 1050, azimuth: 205, polar: 58 },
    landmark: 'flatiron',
    image: {
      src: 'moments/flatiron.webp',
      alt: 'The Flatiron Building in 1905, seen through bare trees across a street deep in snow.',
      credit: 'Detroit Publishing Co., 1905. Library of Congress.',
      width: 640,
      height: 640,
    },
  },
  {
    id: 'empire-state',
    label: 'Empire State Building',
    year: built('empire-state'),
    caption: 'The Empire State Building opened on 1 May 1931 and stayed the world’s tallest building for almost forty years.',
    view: { target: [-1349, -3440], distance: 2900, azimuth: 35, polar: 72 },
    landmark: 'empire-state',
    image: {
      src: 'moments/empire-state.webp',
      alt: 'The Empire State Building seen from the air, standing far above the roofs around it.',
      credit: 'US Army Air Forces, undated. US National Archives.',
      width: 640,
      height: 707,
    },
  },
  {
    id: 'trade-center',
    label: 'World Trade Center',
    year: 1973,
    caption: 'The World Trade Center’s twin towers were dedicated on 4 April 1973 and destroyed on 11 September 2001. They are missing here: this model holds only buildings standing today.',
    view: { target: [-3740, -7580], distance: 2300, azimuth: 28, polar: 46 },
    image: {
      src: 'moments/trade-center.webp',
      alt: 'The twin towers in 1973, seen from the harbour, rising far above the rest of the lower Manhattan skyline.',
      credit: 'Wil Blanche, 1973. US National Archives.',
      width: 640,
      height: 416,
    },
  },
  {
    id: 'today',
    label: 'Today',
    year: summary.lastYear,
    caption: `The ${count.format(summary.total)} buildings standing in Manhattan when the data was fetched, each coloured by the year it was built.`,
    view: HOME,
  },
];
