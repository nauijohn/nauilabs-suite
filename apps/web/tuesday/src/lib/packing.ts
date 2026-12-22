import { ITEMS, type ItemId } from './items';

export type TruckId = 'small' | 'medium' | 'large';
export interface Truck {
  id: TruckId;
  label: string;
  length: number;
  crew: number;
  fee: number;
}
export const TRUCKS = [
  { id: 'small', label: 'Small truck', length: 28, crew: 2, fee: 90 },
  { id: 'medium', label: 'Medium truck', length: 42, crew: 3, fee: 140 },
  { id: 'large', label: 'Large truck', length: 64, crew: 4, fee: 210 },
] as const satisfies readonly Truck[];
export const CARGO_HEIGHT = 12;

export interface Placed {
  key: string;
  item: ItemId;
  x: number;
  y: number;
}
export type Load = readonly Placed[];

export function truckFor(load: Load): Truck {
  const end = load.reduce(
    (furthest, p) => Math.max(furthest, p.x + ITEMS[p.item].w),
    0,
  );
  return TRUCKS.find(({ length }) => length >= end) ?? TRUCKS[2];
}

function overlap(p: Placed, x: number, w: number) {
  return Math.min(x + w, p.x + ITEMS[p.item].w) - Math.max(x, p.x);
}

function top(p: Placed) {
  return p.y + ITEMS[p.item].h;
}

export function landing(
  load: Load,
  item: ItemId,
  x: number,
  length: number,
): number | null {
  const { w, h } = ITEMS[item];
  if (!Number.isInteger(x) || x < 0 || x + w > length) return null;
  let y = 0;
  let support = 0;
  let fragile = false;
  for (const p of load) {
    const width = overlap(p, x, w);
    if (width <= 0 || top(p) < y) continue;
    if (top(p) > y) {
      y = top(p);
      support = 0;
      fragile = false;
    }
    support += width;
    fragile ||= ITEMS[p.item].fragile === true;
  }
  if (y + h > CARGO_HEIGHT || (y > 0 && (fragile || support * 2 < w)))
    return null;
  return y;
}

export function add(load: Load, item: ItemId, key: string): Load | null {
  const current = truckFor(load).length;
  for (const { length } of TRUCKS) {
    if (length < current) continue;
    let best: Placed | undefined;
    for (let x = 0; x <= length - ITEMS[item].w; x++) {
      const y = landing(load, item, x, length);
      if (y === null || (best && y >= best.y)) continue;
      best = { item, key, x, y };
      if (y === 0) break;
    }
    if (best) return [...load, best];
  }
  return null;
}

export function remove(load: Load, key: string): Load {
  if (!load.some((p) => p.key === key)) return load;
  const settled = new Map<string, Placed>();
  const remaining = load.filter((p) => p.key !== key);
  for (const p of [...remaining].sort((a, b) => a.y - b.y)) {
    let y = 0;
    for (const below of settled.values()) {
      if (overlap(below, p.x, ITEMS[p.item].w) > 0) y = Math.max(y, top(below));
    }
    settled.set(p.key, y === p.y ? p : { ...p, y });
  }
  return remaining.map((p) => settled.get(p.key)!);
}

function placeAt(
  load: Load,
  rest: Load,
  p: Placed,
  x: number,
  length: number,
): Load | null {
  const y = landing(rest, p.item, x, length);
  if (y === null) return null;
  // Keep the original order so a move doesn't change the keyboard tab order.
  const positions = new Map(rest.map((item) => [item.key, item]));
  return load.map((item) =>
    item.key === p.key ? { ...p, x, y } : positions.get(item.key)!,
  );
}

export function move(load: Load, key: string, x: number): Load | null {
  const item = load.find((p) => p.key === key);
  if (!item) return null;
  return placeAt(load, remove(load, key), item, x, truckFor(load).length);
}

export function nudge(load: Load, key: string, dir: -1 | 1): Load {
  const item = load.find((p) => p.key === key);
  if (!item) return load;
  const { length } = truckFor(load);
  const rest = remove(load, key);
  for (
    let x = item.x + dir;
    x >= 0 && x + ITEMS[item.item].w <= length;
    x += dir
  ) {
    const next = placeAt(load, rest, item, x, length);
    if (next) return next;
  }
  return load;
}
