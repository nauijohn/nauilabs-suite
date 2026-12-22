/**
 * The flat map's view: which place in the city (metres east and north of the
 * origin) sits in the middle of the canvas, and how many pixels a metre
 * takes. North is up. Pure arithmetic, so it can be tested without a canvas.
 */
export type FlatView = { cx: number; cy: number; scale: number };

export type FlatBounds = { west: number; east: number; south: number; north: number };

/** The furthest out: the whole island in a small phone's window. */
export const MIN_SCALE = 0.012;
/** The closest in: a house is a thumb wide. */
export const MAX_SCALE = 4;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The view that shows everything inside `bounds` in a canvas of this size. */
export function fitView(bounds: FlatBounds, width: number, height: number): FlatView {
  const scale = Math.min(width / (bounds.east - bounds.west), height / (bounds.north - bounds.south));
  return {
    cx: (bounds.west + bounds.east) / 2,
    cy: (bounds.south + bounds.north) / 2,
    scale: clamp(scale || 0, MIN_SCALE, MAX_SCALE),
  };
}

/** Where a place in the city falls on the canvas, in pixels from its top left. */
export function toScreen(view: FlatView, east: number, north: number, width: number, height: number): [number, number] {
  return [width / 2 + (east - view.cx) * view.scale, height / 2 - (north - view.cy) * view.scale];
}

/** The place in the city under a point on the canvas. */
export function toCity(view: FlatView, x: number, y: number, width: number, height: number): [number, number] {
  return [view.cx + (x - width / 2) / view.scale, view.cy - (y - height / 2) / view.scale];
}

/** Zoom by `factor` (above 1 is closer) so the place under the point (px, py) stays under it. */
export function zoomAt(view: FlatView, factor: number, px: number, py: number, width: number, height: number): FlatView {
  if (!(factor > 0)) return view;
  const scale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE);
  if (scale === view.scale) return view;
  const [east, north] = toCity(view, px, py, width, height);
  return { cx: east - (px - width / 2) / scale, cy: north + (py - height / 2) / scale, scale };
}

/** Slide the map by a drag of (dx, dy) pixels, keeping its centre inside `bounds` so the island cannot be lost. */
export function pan(view: FlatView, dx: number, dy: number, bounds: FlatBounds): FlatView {
  return {
    cx: clamp(view.cx - dx / view.scale, bounds.west, bounds.east),
    cy: clamp(view.cy + dy / view.scale, bounds.south, bounds.north),
    scale: view.scale,
  };
}

/** Put a place in the middle, at a given zoom. */
export function centreOn(view: FlatView, place: readonly [number, number], scale: number = view.scale): FlatView {
  return { cx: place[0], cy: place[1], scale: clamp(scale, MIN_SCALE, MAX_SCALE) };
}
