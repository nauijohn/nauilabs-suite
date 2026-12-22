import { fireEvent, render, screen } from '@testing-library/react';

import { loadCity, type LoadedCity } from '../city/load';
import { buildIndex } from '../city/mesh';
import { App } from './App';
import { supportsWebGL } from './webgl';

vi.mock('../city/load', () => ({ loadCity: vi.fn<typeof loadCity>() }));
vi.mock('./webgl', () => ({ supportsWebGL: vi.fn<() => boolean>() }));
// Stands in for the real scene, which needs a graphics card.
vi.mock('../scene/CityScene', async () => {
  const { useEffect } = await import('react');
  return {
    default: ({ onReady, onPoint, highlight }: { onReady: () => void; onPoint: (id: number | null) => void; highlight: number | null }) => {
      // The real scene says it is ready once it has drawn its first frame.
      useEffect(() => onReady(), [onReady]);
      return (
        <div data-testid="city-scene" data-highlight={highlight ?? 'none'}>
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

/** Enough of a city for a page whose scene is a stand-in: one building, and a mesh nobody draws. */
const city = {
  index: buildIndex({
    firstYear: 1719,
    lastYear: 2026,
    land: [],
    parks: [],
    buildings: [{ year: 1913, animYear: 1913, height: 237.7, name: 'Woolworth Building', rings: [[0, 0, 10, 0, 10, 10]] }],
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
});
