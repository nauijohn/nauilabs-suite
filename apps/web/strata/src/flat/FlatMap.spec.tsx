import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';

import { ERA_COLOURS, INK } from '../app/palette';
import { createTimeline } from '../app/timeline-store';
import { buildIndex } from '../city/mesh';
import { FlatMap } from './FlatMap';

const square = (east: number, north: number) => [east - 5, north - 5, east + 5, north - 5, east + 5, north + 5, east - 5, north + 5];
const index = buildIndex({
  firstYear: 1719,
  lastYear: 2026,
  land: [],
  parks: [],
  buildings: [
    { year: 1860, animYear: 1860, height: 10, name: null, rings: [square(0, 0)] },
    { year: 1955, animYear: 1955, height: 10, name: null, rings: [square(100, 0)] },
  ],
});
const ground = { land: [[square(0, 0)]], parks: [] };
const timeline = () => createTimeline({ firstYear: 1719, lastYear: 2026, start: 1900 });

/** Stands in for the browser's 2D canvas: it remembers the colour of everything filled. */
function fakeCanvas() {
  const fills: string[] = [];
  const context = {
    fillStyle: '',
    setTransform: () => {},
    clearRect: () => {},
    fillRect() {
      fills.push(this.fillStyle);
    },
    fill() {
      fills.push(this.fillStyle);
    },
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
  vi.stubGlobal(
    'Path2D',
    class {
      moveTo() {}
      lineTo() {}
      closePath() {}
    },
  );
  return {
    fills,
    clear: () => {
      fills.length = 0;
    },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('FlatMap', () => {
  it('fills only the buildings built by the year on show, each in its era’s colour', async () => {
    const canvas = fakeCanvas();
    const made = timeline();
    render(<FlatMap index={index} ground={ground} timeline={made} view={null} highlight={null} />);

    await waitFor(() => expect(canvas.fills).toContain(ERA_COLOURS[1]));
    expect(canvas.fills).not.toContain(ERA_COLOURS[4]);

    canvas.clear();
    act(() => made.seek(1960));

    await waitFor(() => expect(canvas.fills).toContain(ERA_COLOURS[4]));
    expect(canvas.fills).toContain(ERA_COLOURS[1]);
  });

  it('marks the building it is asked to, in ink, once that building has been built', async () => {
    const canvas = fakeCanvas();
    const made = timeline();
    render(<FlatMap index={index} ground={ground} timeline={made} view={null} highlight={1} />);

    // Building 1 is from 1955, and the year on show is 1900.
    await waitFor(() => expect(canvas.fills).toContain(ERA_COLOURS[1]));
    expect(canvas.fills).not.toContain(INK);

    act(() => made.seek(1960));

    await waitFor(() => expect(canvas.fills.at(-1)).toBe(INK));
  });

  it('says what it is and which year it shows, for someone who cannot see it', () => {
    fakeCanvas();
    const made = timeline();
    render(<FlatMap index={index} ground={ground} timeline={made} view={null} highlight={null} />);

    expect(screen.getByRole('img', { name: 'Map of Manhattan from above: buildings standing today that were built by 1900.' })).toBeTruthy();
  });

  it('can be zoomed without a wheel or a pinch', async () => {
    const canvas = fakeCanvas();
    render(<FlatMap index={index} ground={ground} timeline={timeline()} view={null} highlight={null} />);
    await waitFor(() => expect(canvas.fills.length).toBeGreaterThan(0));

    canvas.clear();
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }));

    await waitFor(() => expect(canvas.fills.length).toBeGreaterThan(0));
    expect(screen.getByRole('button', { name: 'Zoom out' })).toBeTruthy();
  });

  it('stays up, drawing nothing, in a browser that will not give it a canvas to draw on', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const made = timeline();

    render(<FlatMap index={index} ground={ground} timeline={made} view={null} highlight={null} />);
    act(() => made.seek(1960));

    expect(screen.getByRole('img')).toBeTruthy();
  });
});
