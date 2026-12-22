export type ServiceId =
  'gateway' | 'orders' | 'payments' | 'database' | 'queue';
export type InstanceId = `${ServiceId}-0` | `${ServiceId}-1`;
export type EdgeId =
  | 'gateway-orders'
  | 'orders-database'
  | 'orders-payments'
  | 'payments-database'
  | 'orders-queue';
export type Health = 'healthy' | 'degraded' | 'down';
export type RequestKind = 'checkout' | 'flood';
export type RequestStatus =
  'waiting' | 'processing' | 'retrying' | 'succeeded' | 'failed';

export interface ServiceConfig {
  capacity: number;
  latencyMs: number;
  queueCapacity: number;
}

export interface ScenarioConfig {
  version: number;
  seed: string;
  durationMs: number | null;
  arrivalRatePerSecond: number;
  floodRatePerSecond: number;
  slowMultiplier: number;
  overallDeadlineMs: number;
  attemptTimeoutMs: number;
  retryBaseDelayMs: number;
  breakerCooldownMs: number;
  services: Record<ServiceId, ServiceConfig>;
  trafficWaves: { atMs: number; ratePerSecond: number }[];
  incidents: { atMs: number; serviceId: ServiceId; kind: 'slow' | 'crash' }[];
}

export interface InstanceSnapshot {
  id: InstanceId;
  crashed: boolean;
  inFlight: number;
  completed: number;
}

export interface ServiceSnapshot {
  id: ServiceId;
  health: Health;
  slowed: boolean;
  flooded: boolean;
  queueDepth: number;
  inFlight: number;
  completed: number;
  latencyMs: number;
  fulfillmentLagMs: number | null;
  instances: InstanceSnapshot[];
}

export interface RequestSnapshot {
  id: number;
  idempotencyKey: string;
  kind: RequestKind;
  serviceId: ServiceId;
  edgeId: EdgeId | null;
  status: RequestStatus;
  attempt: number;
  progress: number;
  failureReason: string | null;
  totalLatencyMs: number | null;
  attemptedStages: ServiceId[];
}

export interface EventRecord {
  id: number;
  timeMs: number;
  serviceId: ServiceId | null;
  kind: 'action' | 'incident' | 'breaker' | 'challenge' | 'system';
  message: string;
}

export interface SimulationMetrics {
  admittedCheckouts: number;
  successfulCheckouts: number;
  failedCheckouts: number;
  successfulLatenciesMs: number[];
  attempts: Record<ServiceId, number>;
  cacheHits: number;
  cacheMisses: number;
  databaseReads: number;
  databaseWrites: number;
  mitigationCostMs: number;
  lastCostTimeMs: number;
}

export interface SimulationSnapshot {
  timeMs: number;
  running: boolean;
  ended: boolean;
  services: Record<ServiceId, ServiceSnapshot>;
  requests: RequestSnapshot[];
  events: EventRecord[];
  retries: Record<EdgeId, boolean>;
  breakers: Record<EdgeId, 'closed' | 'open' | 'half-open'>;
  breakersEnabled: Record<EdgeId, boolean>;
  cacheEnabled: boolean;
  activeMitigationCost: number;
  metrics: SimulationMetrics;
}

export type SimulationAction =
  | { type: 'crash-instance'; serviceId: ServiceId; instanceId: InstanceId }
  | { type: 'restore-service'; serviceId: ServiceId }
  | { type: 'slow-service'; serviceId: ServiceId; enabled: boolean }
  | { type: 'flood-service'; serviceId: ServiceId; enabled: boolean }
  | { type: 'set-retries'; edgeId: EdgeId; enabled: boolean }
  | { type: 'set-breaker'; edgeId: EdgeId; enabled: boolean }
  | { type: 'set-cache'; enabled: boolean }
  | { type: 'add-replica'; serviceId: ServiceId }
  | { type: 'remove-replica'; serviceId: ServiceId };

export interface Simulation {
  getSnapshot(): SimulationSnapshot;
  advanceTo(timeMs: number): SimulationSnapshot;
  dispatch(action: SimulationAction): SimulationSnapshot;
}
