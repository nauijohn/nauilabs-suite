import type { EdgeId, ServiceId } from '../simulation/types';

export const SERVICE_LABELS: Record<ServiceId, string> = {
  gateway: 'Gateway',
  orders: 'Orders',
  payments: 'Payments',
  database: 'Database',
  queue: 'Queue',
};

export const INCOMING_EDGES: Record<ServiceId, EdgeId[]> = {
  gateway: [],
  orders: ['gateway-orders'],
  payments: ['orders-payments'],
  database: ['orders-database', 'payments-database'],
  queue: ['orders-queue'],
};

export type LaneId = EdgeId | 'entry';
export type Point = readonly [number, number];

export const ROUTES: Record<LaneId, { wide: Point[]; phone: Point[] }> = {
  entry: {
    wide: [
      [0, 42],
      [5, 42],
    ],
    phone: [
      [0, 27],
      [4, 27],
    ],
  },
  'gateway-orders': {
    wide: [
      [21, 42],
      [39, 42],
    ],
    phone: [
      [30, 27],
      [37, 27],
    ],
  },
  'orders-payments': {
    wide: [
      [55, 39],
      [64, 39],
      [64, 23],
      [71, 23],
    ],
    phone: [
      [63, 27],
      [70, 27],
    ],
  },
  'orders-database': {
    wide: [
      [55, 49],
      [61, 49],
      [61, 74],
      [71, 74],
    ],
    phone: [
      [53, 45],
      [53, 53],
      [71, 53],
      [71, 59],
    ],
  },
  'payments-database': {
    wide: [
      [79, 41],
      [79, 57],
    ],
    phone: [
      [83, 45],
      [83, 59],
    ],
  },
  'orders-queue': {
    wide: [
      [47, 60],
      [47, 77],
      [39, 77],
    ],
    phone: [
      [46, 45],
      [46, 53],
      [26, 53],
      [26, 59],
    ],
  },
};

export function edgeLabel(edgeId: LaneId): string {
  if (edgeId === 'entry') return 'Checkout arrivals';
  const [caller, dependency] = edgeId.split('-') as [ServiceId, ServiceId];
  return `${SERVICE_LABELS[caller]} → ${SERVICE_LABELS[dependency]}`;
}

export function formatClock(timeMs: number): string {
  const seconds = Math.floor(timeMs / 1_000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
