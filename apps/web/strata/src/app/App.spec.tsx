import { fireEvent, render, screen, within } from '@testing-library/react';

import { loadCity, type LoadedCity } from '../city/load';
import { buildIndex } from '../city/mesh';
import { summary } from '../city/summary';
import { App } from './App';
import { MOMENTS } from './moment-list';
import { supportsWebGL } from './webgl';

vi.mock('../city/load', () => ({ loadCity: vi.fn<typeof loadCity>() }));
vi.mock('./webgl', () => ({ supportsWebGL: vi.fn<() => boolean>() }));
// Stands in for the real scene, which needs a graphics card.
vi.mock('../scene/CityScene', async () => {
  const { useEffect, useState } = await import('react');
  return {
    default: ({
      onReady,
      onPoint,
      highlight,
      view,
    }: {
      onReady: () => void;
      onPoint: (id: number | null) => void;
      highlight: number | null;
      view: object | null;
    }) => {
      // The real scene says it is ready once it has drawn its first frame.
      useEffect(() => onReady(), [onReady]);
      // The real scene flies once for every view it is handed, even the same place twice.
      const [flights, setFlights] = useState(0);
      useEffect(() => {
        if (view) setFlights((count) => count + 1);
      }, [view]);
      return (
        <div data-testid="city-scene" data-highlight={highlight ?? 'none'} data-view={view ? JSON.stringify(view) : 'none'} data-flights={flights}>
          <button type="button" onClick={() => onPoint(0)}>
            point at a building
          </button>
          <button type="button" onClick={() => onPoint(null)}>
            point at the ground
          </button>
        </div>
      );
    },
  };
});

const empireState = summary.landmarks['empire-state']!;
const around = (east: number, north: number) => [east - 20, north - 20, east + 20, north - 20, east + 20, north + 20, east - 20, north + 20];

/** Enough of a city for a page whose scene is a stand-in: two buildings, one where the summary says the Empire State Building stands, and a mesh nobody draws. */
const city = {
  index: buildIndex({
    firstYear: 1719,
    lastYear: 2026,
    land: [],
    parks: [],
    buildings: [
      { year: 1913, animYear: 1913, height: 237.7, name: 'Woolworth Building', rings: [[0, 0, 10, 0, 10, 10]] },
      { year: 1931, animYear: 1931, height: 377.6, name: 'Empire State Building', rings: [around(empireState.x, empireState.y)] },
    ],
  }),
  mesh: {},
  firstYear: 1719,
  lastYear: 2026,
} as unknown as LoadedCity;

const reducedMotion = (reduce: boolean) =>
  vi.stubGlobal(
    'matchMedia',
    vi.fn<(query: string) => Partial<MediaQueryList>>(() => ({
      matches: reduce,
      addEventListener: () => {},
      removeEventListener: () => {},
    })),
  );

beforeEach(() => {
  vi.mocked(supportsWebGL).mockReturnValue(true);
  vi.mocked(loadCity).mockReset().mockResolvedValue(city);
  reducedMotion(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('App', () => {
  it('names itself and says what the model shows', async () => {
    render(<App />);

    expect(screen.getByRole('heading', { level: 1, name: 'Strata' })).toBeTruthy();
    expect(screen.getByText('Buildings standing today, by the year they were built.')).toBeTruthy();
    await screen.findByTestId('city-scene');
  });

  it('shows the 3D city once it has loaded', async () => {
    render(<App />);

    expect(await screen.findByTestId('city-scene')).toBeTruthy();
    expect(loadCity).toHaveBeenCalledWith({ mesh: true });
  });

  it('has a timeline to drag before the city arrives', () => {
    vi.mocked(loadCity).mockReturnValue(new Promise(() => {}));
    render(<App />);

    expect(screen.getByRole('slider', { name: 'Year' })).toBeTruthy();
    expect(screen.getByText('Loading the city…')).toBeTruthy();
  });

  it('says so when the city does not load, keeps the page usable, and tries again when asked', async () => {
    vi.mocked(loadCity).mockRejectedValueOnce(new Error('The city file answered 404'));
    render(<App />);

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain('The city didn’t load');
    expect(screen.getByRole('heading', { level: 1, name: 'Strata' })).toBeTruthy();
    expect(screen.getByRole('slider', { name: 'Year' })).toBeTruthy();
    expect(screen.queryByTestId('city-scene')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByTestId('city-scene')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(loadCity).toHaveBeenCalledTimes(2);
  });

  it('opens on the present, then grows the city once from 1800 when it has been drawn', async () => {
    render(<App />);
    const slider = screen.getByRole('slider', { name: 'Year' }) as HTMLInputElement;
    expect(slider.value).toBe('2026');

    await screen.findByTestId('city-scene');

    expect(await screen.findByRole('button', { name: 'Pause' })).toBeTruthy();
    expect(Number(slider.value)).toBeGreaterThanOrEqual(1800);
    expect(Number(slider.value)).toBeLessThan(1900);
  });

  it('hands over the moment someone touches the page during the arrival', async () => {
    render(<App />);
    await screen.findByRole('button', { name: 'Pause' });

    fireEvent.pointerDown(document.body);

    expect(await screen.findByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('skips the arrival for someone who asked for less motion, and stays on the present', async () => {
    reducedMotion(true);
    render(<App />);

    await screen.findByTestId('city-scene');

    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    expect((screen.getByRole('slider', { name: 'Year' }) as HTMLInputElement).value).toBe('2026');
  });

  it('shows what the city records about the building being pointed at, and lights it in the model', async () => {
    reducedMotion(true);
    render(<App />);
    await screen.findByTestId('city-scene');

    fireEvent.click(screen.getByRole('button', { name: 'point at a building' }));

    expect(screen.getByText('Woolworth Building')).toBeTruthy();
    expect(screen.getByText('Built 1913 approx.')).toBeTruthy();
    expect(screen.getByText('238 m (780 ft) tall')).toBeTruthy();
    expect(screen.getByTestId('city-scene').getAttribute('data-highlight')).toBe('0');

    fireEvent.click(screen.getByRole('button', { name: 'point at the ground' }));

    expect(screen.queryByText('Woolworth Building')).toBeNull();
    expect(screen.getByTestId('city-scene').getAttribute('data-highlight')).toBe('none');
  });

  describe('moments', () => {
    const moment = MOMENTS.find((each) => each.id === 'empire-state')!;
    const choose = () => fireEvent.click(screen.getByRole('button', { name: new RegExp(moment.label) }));
    const slider = () => screen.getByRole('slider', { name: 'Year' }) as HTMLInputElement;

    beforeEach(() => reducedMotion(true));

    it('offers every moment as a button, before the city arrives', () => {
      vi.mocked(loadCity).mockReturnValue(new Promise(() => {}));
      render(<App />);

      const buttons = within(screen.getByRole('navigation', { name: 'Jump to a moment' })).getAllByRole('button');
      expect(buttons.map((button) => button.textContent)).toEqual(MOMENTS.map((each) => expect.stringContaining(each.label)));
    });

    it('goes to the moment’s year and view, and tells its story with its picture', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');
      expect(screen.getByTestId('city-scene').getAttribute('data-view')).toBe('none');

      choose();

      expect(slider().value).toBe(String(moment.year));
      expect(screen.getByTestId('city-scene').getAttribute('data-view')).toBe(JSON.stringify(moment.view));
      expect(screen.getByText(moment.caption)).toBeTruthy();
      expect(screen.getByRole('img', { name: moment.image!.alt }).getAttribute('src')).toContain(moment.image!.src);
      expect(screen.getByText(moment.image!.credit, { exact: false })).toBeTruthy();
      expect(screen.getByRole('button', { name: new RegExp(moment.label) }).getAttribute('aria-pressed')).toBe('true');
    });

    it('opens the card of the building the moment is about, and lights it', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');

      choose();

      const card = screen.getByRole('complementary', { name: 'Building details' });
      expect(within(card).getByText('Empire State Building')).toBeTruthy();
      expect(within(card).getByText('Built 1931 approx.')).toBeTruthy();
      expect(screen.getByTestId('city-scene').getAttribute('data-highlight')).toBe('1');
    });

    it('lets pointing at another building take the card, and gives it back afterwards', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');
      choose();
      const card = screen.getByRole('complementary', { name: 'Building details' });

      fireEvent.click(screen.getByRole('button', { name: 'point at a building' }));
      expect(within(card).getByText('Woolworth Building')).toBeTruthy();

      fireEvent.click(screen.getByRole('button', { name: 'point at the ground' }));
      expect(within(card).getByText('Empire State Building')).toBeTruthy();
    });

    it('puts the moment away when the year moves on', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');
      choose();

      fireEvent.keyDown(slider(), { key: 'ArrowRight' });

      expect(screen.queryByText(moment.caption)).toBeNull();
      // The card is put away with it: hidden, and empty.
      expect(screen.queryByRole('complementary', { name: 'Building details' })).toBeNull();
      expect(document.querySelector('.card')?.textContent).toBe('');
      expect(screen.getByRole('button', { name: new RegExp(moment.label) }).getAttribute('aria-pressed')).toBe('false');
      expect(screen.getByTestId('city-scene').getAttribute('data-highlight')).toBe('none');
    });

    it('puts the moment away when asked, and leaves the year where it is', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');
      choose();

      fireEvent.click(screen.getByRole('button', { name: 'Close' }));

      expect(screen.queryByText(moment.caption)).toBeNull();
      expect(slider().value).toBe(String(moment.year));
    });

    it('flies again when the same moment is chosen twice', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');
      choose();
      fireEvent.click(screen.getByRole('button', { name: 'Close' }));

      choose();

      expect(screen.getByText(moment.caption)).toBeTruthy();
      expect(screen.getByTestId('city-scene').getAttribute('data-flights')).toBe('2');
    });
  });
});
