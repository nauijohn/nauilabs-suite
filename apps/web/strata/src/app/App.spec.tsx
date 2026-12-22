import { fireEvent, render, screen } from '@testing-library/react';

import { loadCity, type LoadedCity } from '../city/load';
import { App } from './App';
import { supportsWebGL } from './webgl';

vi.mock('../city/load', () => ({ loadCity: vi.fn<typeof loadCity>() }));
vi.mock('./webgl', () => ({ supportsWebGL: vi.fn<() => boolean>() }));
// Stands in for the real scene, which needs a graphics card.
vi.mock('../scene/CityScene', () => ({ default: () => <div data-testid="city-scene" /> }));

/** Enough of a city for a page whose scene is a stand-in. */
const city = { index: { count: 0 }, mesh: {}, firstYear: 1719, lastYear: 2026 } as unknown as LoadedCity;

beforeEach(() => {
  vi.mocked(supportsWebGL).mockReturnValue(true);
  vi.mocked(loadCity).mockReset().mockResolvedValue(city);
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
});
