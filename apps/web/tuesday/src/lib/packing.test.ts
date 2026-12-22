import { ITEMS, PRESETS, type ItemId, type PresetId } from './items';
import {
  add,
  landing,
  move,
  nudge,
  remove,
  truckFor,
  type Load,
  type Placed,
} from './packing';

function build(items: readonly ItemId[]) {
  return items.reduce<Load>((load, item, index) => {
    const next = add(load, item, String(index));
    if (!next) throw new Error(`Could not add ${item}`);
    return next;
  }, []);
}

it('fills the floor first and upgrades only when necessary', () => {
  expect(truckFor([]).id).toBe('small');
  expect(build(['sofa', 'sofa', 'sofa']).map(({ x, y }) => [x, y])).toEqual([
    [0, 0],
    [10, 0],
    [0, 5],
  ]);
  expect(truckFor(build(Array(4).fill('sofa'))).id).toBe('small');
  expect(truckFor(build(Array(5).fill('sofa'))).id).toBe('medium');
});

it('checks cargo bounds, support width and fragile items', () => {
  expect(landing(build(['sofa']), 'box', 0, 28)).toBe(5);
  expect(landing(build(['chair']), 'sofa', 0, 28)).toBeNull();
  expect(landing(build(['tv']), 'box', 0, 28)).toBeNull();
  expect(landing([], 'sofa', 19, 28)).toBeNull();
  expect(landing([], 'sofa', -1, 28)).toBeNull();
});

it('refuses another box when the large truck is full', () => {
  const full = build(Array(84).fill('box'));
  expect(truckFor(full).id).toBe('large');
  expect(add(full, 'box', 'extra')).toBeNull();
  expect(full).toHaveLength(84);
});

const presets: [PresetId, number, string][] = [
  ['studio', 12, 'small'],
  ['oneBed', 19, 'medium'],
  ['threeBed', 29, 'large'],
];

it.each(presets)('packs the %s preset', (id, count, truck) => {
  const load = build(PRESETS[id].items);
  expect(load).toHaveLength(count);
  expect(truckFor(load).id).toBe(truck);
});

it('settles the stack and shrinks the truck after removal', () => {
  expect(
    remove(build(['sofa', 'sofa', 'sofa']), '0').find(
      (item) => item.key === '2',
    ),
  ).toMatchObject({ x: 0, y: 0 });
  expect(truckFor(remove(build(Array(5).fill('sofa')), '4')).id).toBe('small');
});

it('skips blocked columns and leaves impossible moves unchanged', () => {
  const load = build(['tv', 'sofa']);
  expect(move(load, '1', 6)).toBeNull();
  expect(nudge(load, '1', -1)).toBe(load);
  expect(nudge(build(['sofa']), '0', -1)).toEqual(build(['sofa']));
  const withGap: Load = [
    { key: 'tv', item: 'tv', x: 3, y: 0 },
    { key: 'box', item: 'box', x: 0, y: 0 },
  ];
  expect(nudge(withGap, 'box', 1).find(({ key }) => key === 'box')?.x).toBe(10);
});

function sharesColumn(a: Placed, b: Placed) {
  return a.x < b.x + ITEMS[b.item].w && b.x < a.x + ITEMS[a.item].w;
}

it.each(presets)(
  'settles every item after 50 seeded removal orders for %s',
  (id) => {
    for (let seed = 1; seed <= 50; seed++) {
      let random = seed;
      let load = build(PRESETS[id].items);
      while (load.length) {
        random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
        load = remove(load, load[random % load.length].key);
        for (const a of load) {
          const neighbours = load.filter((b) => a !== b && sharesColumn(a, b));
          expect(
            neighbours.every(
              (b) =>
                a.y + ITEMS[a.item].h <= b.y || b.y + ITEMS[b.item].h <= a.y,
            ),
          ).toBe(true);
          expect(
            a.y === 0 || neighbours.some((b) => b.y + ITEMS[b.item].h === a.y),
          ).toBe(true);
        }
      }
    }
  },
);
