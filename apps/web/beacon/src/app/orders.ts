export interface Order {
  id: string;
  customer: string;
  center: string;
  placed: string;
  due: string;
  delivered: string;
}

export const sampleDate = '2026-12-18';
export const statuses = ['Delayed', 'In transit', 'Delivered'] as const;
export type Status = (typeof statuses)[number];
const dayMs = 86_400_000;

export function shiftDate(day: string, offset: number) {
  return new Date(Date.parse(day) + offset * dayMs).toISOString().slice(0, 10);
}

export function lateDays(order: Order, asOf: string) {
  return Math.max(
    0,
    (Date.parse(order.delivered || asOf) - Date.parse(order.due)) / dayMs,
  );
}

export function orderStatus(order: Order, asOf: string): Status {
  if (order.delivered) return 'Delivered';
  return order.due < asOf ? 'Delayed' : 'In transit';
}

const customers = [
  'Marlow Studio',
  'Fern & Form',
  'Northline Supply',
  'Juniper Goods',
  'Loft & Loom',
  'Linden Market',
  'Clay House',
  'Sunday Assembly',
  'Eastbank Home',
  'Westward Co.',
  'Fieldwork Supply',
  'Alto Studio',
];
const centers = ['Melbourne', 'Sydney', 'Brisbane'];
const volumes = [17, 23, 20, 29, 35, 27, 31];
const delays = [1, 2, 1, 4, 8, 2, 0];

export const sampleOrders: Order[] = volumes.flatMap((volume, dayIndex) => {
  const placed = shiftDate(sampleDate, dayIndex - 6);
  return Array.from({ length: volume }, (_, index) => {
    const delayed = index < delays[dayIndex];
    const inTransit = dayIndex >= 5 && index % 3 !== 0;
    return {
      id:
        'BC-' +
        (4800 +
          volumes.slice(0, dayIndex).reduce((sum, count) => sum + count, 0) +
          index),
      customer: customers[(index + dayIndex * 3) % customers.length],
      center: centers[(index + dayIndex) % centers.length],
      placed,
      due: delayed
        ? shiftDate(placed, dayIndex === 5 ? 0 : 1)
        : shiftDate(placed, 3),
      delivered:
        delayed || inTransit
          ? ''
          : shiftDate(placed, Math.min(2, 6 - dayIndex)),
    };
  });
});

const csvFields = [
  'id',
  'customer',
  'center',
  'placed',
  'due',
  'delivered',
] as const;
export const csvColumns = csvFields.join(',');

function csvRows(raw: string) {
  return raw
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line, index) => {
      if (
        !/^(?:"(?:[^"]|"")*"|[^",]*)(?:,(?:"(?:[^"]|"")*"|[^",]*))*$/.test(line)
      ) {
        throw new Error('Check CSV formatting on row ' + (index + 1) + '.');
      }
      return Array.from(
        line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^",]*))/g),
        (match) => (match[1]?.replace(/""/g, '"') ?? match[2]).trim(),
      );
    });
}

function isDate(value: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    shiftDate(value, 0) === value
  );
}

export function parseOrders(raw: string) {
  const [header, ...rows] = csvRows(raw);
  if (header?.join(',') !== csvColumns || !rows.length) {
    throw new Error(
      'Use the template column order and include at least one order.',
    );
  }
  const ids = new Set<string>();
  return rows.map(
    (
      [id, customer, center, placed, due, delivered, ...extra],
      index,
    ): Order => {
      const row = index + 2;
      if (
        !id ||
        !customer ||
        !center ||
        !placed ||
        !due ||
        delivered === undefined ||
        extra.length
      ) {
        throw new Error(
          'Row ' +
            row +
            ' needs six columns. Leave only the delivered date blank for an open order.',
        );
      }
      if (
        !isDate(placed) ||
        !isDate(due) ||
        (delivered && !isDate(delivered)) ||
        due < placed ||
        (delivered && delivered < placed)
      ) {
        throw new Error(
          'Check the dates on row ' +
            row +
            '. Use YYYY-MM-DD and enter the placed date first.',
        );
      }
      if (ids.has(id))
        throw new Error('Order ' + id + ' is listed more than once.');
      ids.add(id);
      return { id, customer, center, placed, due, delivered };
    },
  );
}
