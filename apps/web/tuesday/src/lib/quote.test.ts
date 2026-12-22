import { PRESETS, type ItemId } from './items';
import { add, type Load } from './packing';
import { quote, schedule, type Trip } from './quote';

function build(items: readonly ItemId[]) {
  return items.reduce<Load>(
    (load, item, index) => add(load, item, String(index))!,
    [],
  );
}

const studio = build(PRESETS.studio.items);
const oneBed = build(PRESETS.oneBed.items);
const threeBed = build(PRESETS.threeBed.items);

it('has no price or schedule for an empty truck', () => {
  expect(quote([], { miles: 10, flights: 0 })).toBeNull();
  expect(schedule([], { miles: 10, flights: 0 })).toEqual([]);
});

const cases: [Load, Trip['flights'], string, number, number][] = [
  [build(['box']), 0, 'small', 2, 296],
  [studio, 0, 'small', 4, 472],
  [studio, 2, 'small', 4.5, 516],
  [oneBed, 0, 'medium', 4.5, 764],
  [oneBed, 2, 'medium', 5, 830],
  [threeBed, 0, 'large', 5, 1120],
  [threeBed, 2, 'large', 6, 1296],
];

it.each(cases)(
  'quotes case %# with each charge accounted for',
  (load, flights, id, hours, total) => {
    const result = quote(load, { miles: 10, flights })!;
    expect(result).toMatchObject({ truck: { id }, hours, total });
    expect(result.labour + result.truckFee + result.distance).toBe(total);
  },
);

it('rounds the studio stops to five minutes and uses quoted hours for done', () => {
  expect(
    schedule(studio, { miles: 10, flights: 0 }).map(({ time }) => time),
  ).toEqual(['8:00 am', '8:30 am', '10:00 am', '10:20 am', '12:00 pm']);
});
