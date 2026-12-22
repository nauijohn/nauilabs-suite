import { centreOn, fitView, type FlatView, MAX_SCALE, MIN_SCALE, pan, toCity, toScreen, zoomAt } from './flatView';

const bounds = { west: -6000, east: 6000, south: -11000, north: 11000 };
const view: FlatView = { cx: 100, cy: -200, scale: 0.5 };

describe('fitView', () => {
  it('centres the island and fits all of it in a wide window', () => {
    const fitted = fitView(bounds, 1400, 700);
    expect(fitted.cx).toBe(0);
    expect(fitted.cy).toBe(0);
    // The height is the tight side: 22 km in 700 pixels.
    expect(fitted.scale).toBeCloseTo(700 / 22000);
  });

  it('fits by width in a window narrower than the island is', () => {
    expect(fitView(bounds, 300, 2000).scale).toBeCloseTo(300 / 12000);
  });

  it('gives a usable view of a canvas with no size yet', () => {
    expect(fitView(bounds, 0, 0).scale).toBe(MIN_SCALE);
  });
});

describe('toScreen and toCity', () => {
  it('put the view’s centre in the middle of the canvas, with north up', () => {
    expect(toScreen(view, 100, -200, 800, 600)).toEqual([400, 300]);
    expect(toScreen(view, 300, -200, 800, 600)).toEqual([500, 300]);
    expect(toScreen(view, 100, 0, 800, 600)).toEqual([400, 200]);
  });

  it('undo each other', () => {
    const [x, y] = toScreen(view, -1349, -3492, 800, 600);
    const [east, north] = toCity(view, x, y, 800, 600);
    expect(east).toBeCloseTo(-1349);
    expect(north).toBeCloseTo(-3492);
  });
});

describe('zoomAt', () => {
  it('keeps the place under the cursor where it is', () => {
    const before = toCity(view, 650, 120, 800, 600);
    const zoomed = zoomAt(view, 1.6, 650, 120, 800, 600);
    const after = toCity(zoomed, 650, 120, 800, 600);
    expect(zoomed.scale).toBeCloseTo(0.8);
    expect(after[0]).toBeCloseTo(before[0]);
    expect(after[1]).toBeCloseTo(before[1]);
  });

  it('stops at the closest and furthest zoom, without sliding sideways there', () => {
    expect(zoomAt(view, 1000, 650, 120, 800, 600).scale).toBe(MAX_SCALE);
    expect(zoomAt(view, 0.0001, 650, 120, 800, 600).scale).toBe(MIN_SCALE);
    const stuck = { ...view, scale: MAX_SCALE };
    expect(zoomAt(stuck, 2, 650, 120, 800, 600)).toEqual(stuck);
  });

  it('ignores a factor that is not a positive number', () => {
    expect(zoomAt(view, 0, 1, 1, 800, 600)).toEqual(view);
    expect(zoomAt(view, Number.NaN, 1, 1, 800, 600)).toEqual(view);
  });
});

describe('pan', () => {
  it('moves the map with the finger: dragging right brings the west into view', () => {
    const moved = pan(view, 50, 0, bounds);
    expect(moved.cx).toBeCloseTo(100 - 50 / 0.5);
    expect(moved.cy).toBe(-200);
    expect(pan(view, 0, 50, bounds).cy).toBeCloseTo(-200 + 50 / 0.5);
  });

  it('never loses the island: the centre stays inside its bounds', () => {
    expect(pan(view, -1e7, 1e7, bounds)).toMatchObject({ cx: bounds.east, cy: bounds.north });
    expect(pan(view, 1e7, -1e7, bounds)).toMatchObject({ cx: bounds.west, cy: bounds.south });
  });
});

describe('centreOn', () => {
  it('centres a place and comes in close enough to see its buildings', () => {
    expect(centreOn(view, [-1349, -3492], 0.9)).toEqual({ cx: -1349, cy: -3492, scale: 0.9 });
  });

  it('keeps the zoom inside its limits', () => {
    expect(centreOn(view, [0, 0], 99).scale).toBe(MAX_SCALE);
  });
});
