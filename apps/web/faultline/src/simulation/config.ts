import type { EdgeId, ScenarioConfig } from './types';

export const PRODUCT_CATALOG = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export const EDGE_IDS: EdgeId[] = [
  'gateway-orders',
  'orders-database',
  'orders-payments',
  'payments-database',
  'orders-queue',
];

export const BASE_CONFIG: ScenarioConfig = {
  version: 1,
  seed: 'free-play-v1',
  durationMs: null,
  arrivalRatePerSecond: 8,
  floodRatePerSecond: 30,
  slowMultiplier: 4,
  overallDeadlineMs: 3000,
  attemptTimeoutMs: 900,
  retryBaseDelayMs: 100,
  breakerCooldownMs: 2000,
  services: {
    gateway: { capacity: 32, latencyMs: 20, queueCapacity: 120 },
    orders: { capacity: 12, latencyMs: 60, queueCapacity: 120 },
    payments: { capacity: 8, latencyMs: 180, queueCapacity: 100 },
    database: { capacity: 10, latencyMs: 120, queueCapacity: 120 },
    queue: { capacity: 5, latencyMs: 120, queueCapacity: 120 },
  },
  trafficWaves: [],
  incidents: [],
};

export const BLACK_FRIDAY_CONFIG: ScenarioConfig = {
  ...BASE_CONFIG,
  seed: 'black-friday-v1',
  durationMs: 90_000,
  trafficWaves: [
    { atMs: 0, ratePerSecond: 8 },
    { atMs: 10_000, ratePerSecond: 18 },
    { atMs: 20_000, ratePerSecond: 32 },
    { atMs: 35_000, ratePerSecond: 40 },
    { atMs: 75_000, ratePerSecond: 24 },
  ],
  incidents: [
    { atMs: 25_000, serviceId: 'payments', kind: 'slow' },
    { atMs: 55_000, serviceId: 'queue', kind: 'crash' },
  ],
};

export const MITIGATION_COSTS = {
  replica: 20,
  cache: 12,
  breaker: 4,
  retries: 2,
} as const;
