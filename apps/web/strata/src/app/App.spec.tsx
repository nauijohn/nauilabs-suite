import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';

import { loadCity, type LoadedCity } from '../city/load';
import { buildIndex } from '../city/mesh';
import { summary } from '../city/summary';
import { App } from './App';
import { MOMENTS } from './moment-list';
import { supportsWebGL } from './webgl';

vi.mock('../city/load', () => ({ loadCity: vi.fn<typeof loadCity>() }));
vi.mock('./webgl', () => ({ supportsWebGL: vi.fn<() => boolean>() }));
/** Flipped by a test to make the stand-in scene throw as it draws, as a renderer that cannot start does. */
const scene = vi.hoisted(() => ({ throws: false }));
// Stands in for the real scene, which needs a graphics card.
vi.mock('../scene/CityScene', async () => {
  const { useEffect, useState } = await import('react');
  return {
    default: ({
      onReady,
      onPoint,
      onSlow,
      onFail,
      highlight,
      view,
      pixelRatio,
    }: {
      onReady: () => void;
      onPoint: (id: number | null) => void;
      onSlow: () => void;
      onFail: () => void;
      highlight: number | null;
      view: object | null;
      pixelRatio: number;
    }) => {
      if (scene.throws) throw new Error('The renderer would not start');
      // The real scene says it is ready once it has drawn its first frame.
      useEffect(() => onReady(), [onReady]);
      // Taking a real scene down throws its graphics context away, and the browser reports that as a context lost.
      useEffect(() => () => onFail(), [onFail]);
      // The real scene flies once for every view it is handed, even the same place twice.
      const [flights, setFlights] = useState(0);
      useEffect(() => {
        if (view) setFlights((count) => count + 1);
      }, [view]);
      return (
        <div
          data-testid="city-scene"
          data-highlight={highlight ?? 'none'}
          data-view={view ? JSON.stringify(view) : 'none'}
          data-flights={flights}
          data-pixel-ratio={pixelRatio}
        >
          <button type="button" onClick={() => onPoint(0)}>
            point at a building
          </button>
          <button type="button" onClick={() => onPoint(null)}>
            point at the ground
          </button>
          <button type="button" onClick={onSlow}>
            the scene is slow
          </button>
          <button type="button" onClick={onFail}>
            the scene can no longer draw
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
  ground: { land: [], parks: [] },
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

const flatMap = () => screen.queryByRole('img', { name: /^Map of Manhattan from above/ });

beforeEach(() => {
  scene.throws = false;
  vi.mocked(supportsWebGL).mockReturnValue(true);
  vi.mocked(loadCity).mockReset().mockResolvedValue(city);
  reducedMotion(false);
  // The test browser has no canvas to draw on; the flat map must cope, quietly.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  // Nor does it open dialogs: stand in for the two calls the page makes.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
  window.history.replaceState({}, '', '/');
});

afterEach(() => {
  vi.restoreAllMocks();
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

  it('pauses when Pause is pressed with a pointer during the arrival', async () => {
    render(<App />);
    const button = await screen.findByRole('button', { name: 'Pause' });

    // A press is a pointer going down, then a click.
    fireEvent.pointerDown(button);
    fireEvent.click(button);

    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('pauses when Pause is pressed from the keyboard during the arrival', async () => {
    render(<App />);
    const button = await screen.findByRole('button', { name: 'Pause' });

    // The space bar on a button is a key going down, then a click.
    fireEvent.keyDown(button, { key: ' ' });
    fireEvent.click(button);

    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  it('still hands over when another key is pressed on the play button during the arrival', async () => {
    render(<App />);
    const button = await screen.findByRole('button', { name: 'Pause' });

    fireEvent.keyDown(button, { key: 'Tab' });

    expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
  });

  describe('when someone uses the page while the city is still loading', () => {
    /** Renders the page with a city that arrives only when the returned function is called. */
    const renderBeforeTheCity = () => {
      let arrive!: () => void;
      vi.mocked(loadCity).mockReturnValue(new Promise((resolve) => (arrive = () => resolve(city))));
      render(<App />);
      return async () => {
        arrive();
        await screen.findByTestId('city-scene');
      };
    };
    const slider = () => screen.getByRole('slider', { name: 'Year' }) as HTMLInputElement;

    it('keeps the year they dragged to, and does not start the arrival over it', async () => {
      const theCityArrives = renderBeforeTheCity();
      fireEvent.change(slider(), { target: { value: '1900' } });

      await theCityArrives();

      expect(slider().value).toBe('1900');
      expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    });

    it('keeps the moment they chose, even one set in the year the page opens on', async () => {
      const theCityArrives = renderBeforeTheCity();
      const today = MOMENTS.find((each) => each.id === 'today')!;
      fireEvent.click(screen.getByRole('button', { name: new RegExp(today.label) }));

      await theCityArrives();

      expect(slider().value).toBe(String(today.year));
      expect(screen.getByRole('button', { name: new RegExp(today.label) }).getAttribute('aria-pressed')).toBe('true');
      expect(screen.getByRole('button', { name: 'Play' })).toBeTruthy();
    });

    it('still grows the city for someone who only waited', async () => {
      const theCityArrives = renderBeforeTheCity();

      await theCityArrives();

      expect(await screen.findByRole('button', { name: 'Pause' })).toBeTruthy();
    });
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

    it('takes the card from a building that was tapped before the moment was chosen', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');
      // A finger does not leave the model the way a mouse does: the last building tapped stays pointed at.
      fireEvent.click(screen.getByRole('button', { name: 'point at a building' }));
      const card = screen.getByRole('complementary', { name: 'Building details' });
      expect(within(card).getByText('Woolworth Building')).toBeTruthy();

      choose();

      expect(within(card).getByText('Empire State Building')).toBeTruthy();
      expect(screen.getByTestId('city-scene').getAttribute('data-highlight')).toBe('1');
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

  describe('when 3D is not to be had', () => {
    it('shows the flat map in a browser without WebGL, says why, and never builds the 3D mesh', async () => {
      vi.mocked(supportsWebGL).mockReturnValue(false);
      render(<App />);

      await waitFor(() => expect(flatMap()).toBeTruthy());
      expect(loadCity).toHaveBeenCalledWith({ mesh: false });
      expect(screen.queryByTestId('city-scene')).toBeNull();
      expect(screen.getByText('This browser can’t draw the city in 3D, so here it is from above.')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Try 3D' })).toBeNull();
      expect(screen.getByRole('slider', { name: 'Year' })).toBeTruthy();
    });

    it('shows the flat map when the 3D scene throws, instead of a blank page', async () => {
      scene.throws = true;
      vi.spyOn(console, 'error').mockImplementation(() => {});
      render(<App />);

      await waitFor(() => expect(flatMap()).toBeTruthy());
      expect(screen.getByRole('heading', { level: 1, name: 'Strata' })).toBeTruthy();
      expect(screen.getByText('The 3D city stopped working here, so here it is from above.')).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Try 3D' })).toBeNull();
    });

    it('shows the flat map when the scene says it can no longer draw', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');

      fireEvent.click(screen.getByRole('button', { name: 'the scene can no longer draw' }));

      expect(flatMap()).toBeTruthy();
      expect(screen.queryByTestId('city-scene')).toBeNull();
      expect(screen.getByText('The 3D city stopped working here, so here it is from above.')).toBeTruthy();
    });

    it('keeps the moments working on the flat map', async () => {
      vi.mocked(supportsWebGL).mockReturnValue(false);
      render(<App />);
      await waitFor(() => expect(flatMap()).toBeTruthy());

      fireEvent.click(screen.getByRole('button', { name: /Empire State Building/ }));

      expect((screen.getByRole('slider', { name: 'Year' }) as HTMLInputElement).value).toBe('1931');
      expect(flatMap()?.getAttribute('aria-label')).toContain('built by 1931');
      expect(within(screen.getByRole('complementary', { name: 'Building details' })).getByText('Empire State Building')).toBeTruthy();
    });
  });

  describe('on a device that draws the city slowly', () => {
    beforeEach(() => {
      reducedMotion(true);
      vi.stubGlobal('devicePixelRatio', 2);
    });
    const slow = () => fireEvent.click(screen.getByRole('button', { name: 'the scene is slow' }));

    it('first draws fewer pixels', async () => {
      render(<App />);
      expect((await screen.findByTestId('city-scene')).getAttribute('data-pixel-ratio')).toBe('2');

      slow();

      expect(screen.getByTestId('city-scene').getAttribute('data-pixel-ratio')).toBe('1');
      expect(flatMap()).toBeNull();
    });

    it('then gives up on 3D for the flat map, and offers the way back', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');

      slow();
      slow();

      expect(flatMap()).toBeTruthy();
      expect(screen.queryByTestId('city-scene')).toBeNull();
      expect(screen.getByText('The 3D city was drawing slowly on this device, so here it is from above.')).toBeTruthy();
      expect(screen.getByRole('button', { name: 'Try 3D' })).toBeTruthy();
    });

    it('goes back to 3D when asked, and then stays there however slow it is', async () => {
      render(<App />);
      await screen.findByTestId('city-scene');
      slow();
      slow();

      fireEvent.click(screen.getByRole('button', { name: 'Try 3D' }));

      expect(await screen.findByTestId('city-scene')).toBeTruthy();
      expect(flatMap()).toBeNull();
      slow();
      slow();
      expect(screen.getByTestId('city-scene')).toBeTruthy();
      expect(flatMap()).toBeNull();
    });

    it('opens on the flat map when the address asks for it, with the way to 3D', async () => {
      window.history.replaceState({}, '', '/?flat');
      render(<App />);

      await waitFor(() => expect(flatMap()).toBeTruthy());
      expect(screen.queryByTestId('city-scene')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Try 3D' }));

      expect(await screen.findByTestId('city-scene')).toBeTruthy();
    });
  });

  describe('about the data', () => {
    it('credits the data on the page itself, always', () => {
      vi.mocked(loadCity).mockReturnValue(new Promise(() => {}));
      render(<App />);

      expect(screen.getByText('Building data: NYC Open Data.')).toBeTruthy();
    });

    it('opens a panel that says where the data is from, when it was fetched and what it leaves out', async () => {
      render(<App />);
      expect(screen.queryByRole('dialog')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'About the data' }));

      const panel = within(screen.getByRole('dialog', { name: 'About the data' }));
      // Where from, and when.
      expect(panel.getByText(/NYC Open Data/, { selector: 'p' })).toBeTruthy();
      expect(panel.getByText(/Building Footprints/)).toBeTruthy();
      expect(panel.getByText(/22 December 2026/)).toBeTruthy();
      // The page does fetch its own pictures and 3D code as it goes: the promise is only about the city's servers.
      expect(panel.getByText(/Nothing is fetched from the city while you use the page\./)).toBeTruthy();
      // The four limits.
      expect(panel.getByText(/demolished/)).toBeTruthy();
      expect(panel.getByText(/approximate/)).toBeTruthy();
      expect(panel.getByText(/spreads/)).toBeTruthy();
      expect(panel.getByText(/outline pushed up to the height of its roof/)).toBeTruthy();
      // The chart's scale, a known gap that the panel owns up to.
      expect(panel.getByText(/square-root/)).toBeTruthy();
      // The credits.
      expect(panel.getByText(/Library of Congress/)).toBeTruthy();
      expect(panel.getByText(/US National Archives/)).toBeTruthy();
      expect(panel.getByText(/three\.js/)).toBeTruthy();
    });

    it('closes again', async () => {
      render(<App />);
      fireEvent.click(screen.getByRole('button', { name: 'About the data' }));

      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Close' }));

      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });
});
