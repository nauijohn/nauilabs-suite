import { Minus, Plus } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { ERA_COLOURS, GROUND, INK } from '../app/palette';
import type { Timeline } from '../app/timeline-store';
import { useTimelineYear } from '../app/useTimeline';
import type { GroundOutlines } from '../city/city.worker';
import type { CityIndex } from '../city/mesh';
import { BOUNDS, type CameraView } from '../scene/camera';
import { centreOn, fitView, type FlatView, pan, zoomAt } from './flatView';

export type FlatMapProps = {
  index: CityIndex;
  ground: GroundOutlines;
  timeline: Timeline;
  /** A moment's view: the map centres on its target. Null leaves the map where the person put it. */
  view: CameraView | null;
  /** A building to mark in ink, or null: the one a moment is about. */
  highlight: number | null;
};

/** From this far off, a 3D view is of the whole island, and the map shows the whole island for it. */
const WHOLE_ISLAND_FROM = 9000;
/** How much of the ground a 3D view takes in, top to bottom, per metre of distance: the scene's 32° lens. */
const GROUND_PER_DISTANCE = 2 * Math.tan((16 * Math.PI) / 180);
/** One press of a zoom button, and one notch of a wheel at its usual speed. */
const ZOOM_STEP = 1.5;

type Layer = { year: number; era: number; path: Path2D };

function trace(path: Path2D, ring: ArrayLike<number>, from: number, to: number) {
  if (to - from < 6) return;
  // North is up on the map and down in canvas coordinates.
  path.moveTo(ring[from]!, 0 - ring[from + 1]!);
  for (let i = from + 2; i < to; i += 2) path.lineTo(ring[i]!, 0 - ring[i + 1]!);
  path.closePath();
}

function groundPath(polygons: GroundOutlines['land']): Path2D {
  const path = new Path2D();
  for (const polygon of polygons) for (const ring of polygon) trace(path, ring, 0, ring.length);
  return path;
}

/**
 * The buildings as paths, in city metres: one for each year and era that has
 * any, in order of year. Showing a year is then filling every path up to it,
 * and no building is looked at again after this.
 */
function buildingLayers(index: CityIndex): Layer[] {
  const layers = new Map<number, Layer>();
  for (let id = 0; id < index.count; id++) {
    const year = index.animYears[id]!;
    const era = index.eras[id]!;
    const key = year * 16 + era;
    let layer = layers.get(key);
    if (!layer) {
      layer = { year, era, path: new Path2D() };
      layers.set(key, layer);
    }
    for (let ring = index.buildingRings[id]!; ring < index.buildingRings[id + 1]!; ring++) {
      trace(layer.path, index.ringCoords, index.ringOffsets[ring]!, index.ringOffsets[ring + 1]!);
    }
  }
  return [...layers.values()].sort((a, b) => a.year - b.year || a.era - b.era);
}

/**
 * Manhattan from straight above, for a browser that cannot draw the 3D city:
 * the same outlines, colours and timeline. Drag to move it, wheel or pinch to
 * zoom, or use the buttons. A safety net: buildings appear in their year but
 * do not rise.
 */
export function FlatMap({ index, ground, timeline, view, highlight }: FlatMapProps) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const year = useTimelineYear(timeline);
  /** Set by the effect below: asks for one redraw, however many things changed this frame. */
  const redraw = useRef<() => void>(() => {});
  /** Set by the effect below: changes the view and redraws. */
  const reframe = useRef<(change: (view: FlatView, width: number, height: number) => FlatView) => void>(() => {});
  const shownYear = useRef(year);
  const marked = useRef(highlight);

  useEffect(() => {
    const element = canvas.current;
    // No canvas to draw on, or no way to describe shapes to it: the page stays up with an empty map.
    const context = element?.getContext('2d') ?? null;
    if (!element || !context || typeof Path2D === 'undefined') return;

    const land = groundPath(ground.land);
    const parks = groundPath(ground.parks);
    const layers = buildingLayers(index);
    let width = 0;
    let height = 0;
    let ratio = 1;
    let current: FlatView | null = null;
    let frame = 0;

    const draw = () => {
      frame = 0;
      if (!current) return;
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.fillStyle = GROUND.water;
      context.fillRect(0, 0, element.width, element.height);
      // From here on, coordinates are city metres: east right, north up.
      const scale = current.scale * ratio;
      context.setTransform(scale, 0, 0, scale, (width / 2) * ratio - current.cx * scale, (height / 2) * ratio + current.cy * scale);
      context.fillStyle = GROUND.land;
      context.fill(land, 'evenodd');
      context.fillStyle = GROUND.park;
      context.fill(parks, 'evenodd');
      for (const layer of layers) {
        if (layer.year > shownYear.current) break;
        context.fillStyle = ERA_COLOURS[layer.era] ?? ERA_COLOURS[ERA_COLOURS.length - 1];
        context.fill(layer.path, 'evenodd');
      }
      // The marked building, over the rest, once its year has come.
      const id = marked.current;
      if (id !== null && id >= 0 && id < index.count && index.animYears[id]! <= shownYear.current) {
        const path = new Path2D();
        for (let ring = index.buildingRings[id]!; ring < index.buildingRings[id + 1]!; ring++) {
          trace(path, index.ringCoords, index.ringOffsets[ring]!, index.ringOffsets[ring + 1]!);
        }
        context.fillStyle = INK;
        context.fill(path, 'evenodd');
      }
    };
    const ask = () => {
      frame ||= requestAnimationFrame(draw);
    };
    const measure = () => {
      const fresh = current === null || width === 0 || height === 0;
      width = element.clientWidth;
      height = element.clientHeight;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.round(width * ratio);
      element.height = Math.round(height * ratio);
      // Until the person moves it, the map shows the whole island, whatever the window does.
      if (fresh || !moved) current = fitView(BOUNDS, width, height);
      ask();
    };
    let moved = false;
    redraw.current = ask;
    reframe.current = (change) => {
      if (!current) return;
      moved = true;
      current = change(current, width, height);
      ask();
    };
    measure();

    // Fingers and the mouse: one pointer drags, two pinch.
    const pointers = new Map<number, { x: number; y: number }>();
    const place = (event: PointerEvent | WheelEvent) => {
      const box = element.getBoundingClientRect();
      return { x: event.clientX - box.left, y: event.clientY - box.top };
    };
    const down = (event: PointerEvent) => {
      pointers.set(event.pointerId, place(event));
      element.setPointerCapture?.(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      const before = pointers.get(event.pointerId);
      if (!before) return;
      const now = place(event);
      const others = [...pointers.entries()].filter(([id]) => id !== event.pointerId).map(([, at]) => at);
      pointers.set(event.pointerId, now);
      const other = others[0];
      if (!other) {
        reframe.current((at) => pan(at, now.x - before.x, now.y - before.y, BOUNDS));
        return;
      }
      // Two fingers: zoom by how much they spread, about the point between them.
      const spread = Math.hypot(now.x - other.x, now.y - other.y) / Math.max(Math.hypot(before.x - other.x, before.y - other.y), 1);
      reframe.current((at, w, h) => zoomAt(at, spread, (now.x + other.x) / 2, (now.y + other.y) / 2, w, h));
    };
    const up = (event: PointerEvent) => pointers.delete(event.pointerId);
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const at = place(event);
      reframe.current((before, w, h) => zoomAt(before, ZOOM_STEP ** (0 - event.deltaY / 240), at.x, at.y, w, h));
    };
    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('wheel', wheel, { passive: false });
    const watcher = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    watcher?.observe(element);
    window.addEventListener('resize', measure);
    return () => {
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('wheel', wheel);
      watcher?.disconnect();
      window.removeEventListener('resize', measure);
      cancelAnimationFrame(frame);
      redraw.current = () => {};
      reframe.current = () => {};
    };
  }, [index, ground]);

  useEffect(() => {
    shownYear.current = year;
    marked.current = highlight;
    redraw.current();
  }, [year, highlight]);

  // A moment: centre on its place, as close as the 3D view of it would be.
  useEffect(() => {
    if (!view) return;
    reframe.current((at, width, height) =>
      view.distance >= WHOLE_ISLAND_FROM
        ? fitView(BOUNDS, width, height)
        : centreOn(at, view.target, height / (view.distance * GROUND_PER_DISTANCE)),
    );
  }, [view]);

  const zoom = (factor: number) => reframe.current((at, width, height) => zoomAt(at, factor, width / 2, height / 2, width, height));
  return (
    <div className="flat">
      {/* A picture drawn by script: it needs the picture role and a description, and an <img> cannot be drawn on. */}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
      <canvas ref={canvas} role="img" aria-label={`Map of Manhattan from above: buildings standing today that were built by ${year}.`} />
      <div className="flat-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => zoom(ZOOM_STEP)}>
          <Plus aria-hidden="true" />
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => zoom(1 / ZOOM_STEP)}>
          <Minus aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
