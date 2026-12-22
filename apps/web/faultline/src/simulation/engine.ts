import { CircuitBreaker } from './circuit-breaker';
import type { BreakerPermit } from './circuit-breaker';
import {
  BASE_CONFIG,
  EDGE_IDS,
  MITIGATION_COSTS,
  PRODUCT_CATALOG,
} from './config';
import { EventQueue } from './event-queue';
import { createRandom } from './random';
import { nextRetryDelayMs } from './retry-policy';
import type {
  EdgeId,
  EventRecord,
  Health,
  InstanceId,
  RequestKind,
  RequestSnapshot,
  RequestStatus,
  ScenarioConfig,
  ServiceId,
  ServiceSnapshot,
  Simulation,
  SimulationAction,
  SimulationMetrics,
  SimulationSnapshot,
} from './types';

type EngineEvent =
  | { kind: 'arrival'; requestId: number; target?: ServiceId }
  | {
      kind: 'attempt-timeout';
      requestId: number;
      attempt: number;
      stageIndex: number;
      token: number;
    }
  | {
      kind: 'service-complete';
      requestId: number;
      attempt: number;
      stageIndex: number;
      token: number;
      instanceId: InstanceId;
      serviceId: ServiceId;
    }
  | { kind: 'deadline'; requestId: number }
  | { kind: 'retry'; requestId: number; stageIndex: number }
  | { kind: 'breaker-probe'; edgeId: EdgeId }
  | { kind: 'wave'; ratePerSecond: number }
  | { kind: 'incident'; serviceId: ServiceId; incident: 'slow' | 'crash' }
  | { kind: 'end' };

const CHECKOUT_STAGES = [
  { serviceId: 'gateway', edgeId: null, databaseOperation: null },
  { serviceId: 'orders', edgeId: 'gateway-orders', databaseOperation: null },
  {
    serviceId: 'database',
    edgeId: 'orders-database',
    databaseOperation: 'read',
  },
  { serviceId: 'payments', edgeId: 'orders-payments', databaseOperation: null },
  {
    serviceId: 'database',
    edgeId: 'payments-database',
    databaseOperation: 'write',
  },
  { serviceId: 'queue', edgeId: 'orders-queue', databaseOperation: null },
] as const;

const SERVICE_IDS: ServiceId[] = [
  'gateway',
  'orders',
  'payments',
  'database',
  'queue',
];

const SERVICE_LABELS: Record<ServiceId, string> = {
  gateway: 'Gateway',
  orders: 'Orders',
  payments: 'Payments',
  database: 'Database',
  queue: 'Queue',
};

function faultMessage(
  serviceId: ServiceId,
  fault: 'crash' | 'slow' | 'flood' | 'restore',
): string {
  if (fault === 'crash')
    return `${SERVICE_LABELS[serviceId]} stopped. Callers are waiting, and their deadlines are still running.`;
  if (fault === 'slow')
    return `${SERVICE_LABELS[serviceId]} is slow. Work occupies capacity longer and queues can grow.`;
  if (fault === 'flood')
    return `${SERVICE_LABELS[serviceId]} is flooded. Extra work now competes for the same capacity.`;
  return `${SERVICE_LABELS[serviceId]} restored. Queued work can recover if capacity is available.`;
}

interface BreakerCall {
  edgeId: EdgeId;
  permit: BreakerPermit;
  generation: number;
}

interface MutableRequest {
  id: number;
  kind: RequestKind;
  stageIndex: number;
  serviceId: ServiceId;
  status: RequestStatus;
  attempt: number;
  activeAttemptToken: number | null;
  breakerCall: BreakerCall | null;
  arrivedAtMs: number;
  startedAtMs: number;
  deadlineAtMs: number;
  instanceId: InstanceId | null;
  idempotencyKey: string;
  cacheKey: number;
  failureReason: string | null;
  totalLatencyMs: number | null;
  attemptedStages: ServiceId[];
}

interface MutableInstance {
  id: InstanceId;
  crashed: boolean;
  inFlight: number;
  completed: number;
}

interface MutableService {
  id: ServiceId;
  instances: Map<InstanceId, MutableInstance>;
  waiting: MutableRequest[];
  durableWaiting: MutableRequest[];
  slowed: boolean;
  flooded: boolean;
  completed: number;
  totalLatencyMs: number;
  fulfillmentLagMs: number | null;
}

interface Occupancy {
  requestId: number;
  token: number;
  instanceId: InstanceId;
  serviceId: ServiceId;
}

interface AttemptRecord {
  requestId: number;
  attempt: number;
  stageIndex: number;
  token: number;
  instanceId: InstanceId;
  serviceId: ServiceId;
  startedAtMs: number;
  durationMs: number;
  databaseOperation: 'read' | 'write' | null;
  cacheEpoch: number;
  breakerCall: BreakerCall | null;
}

interface FulfillmentJob {
  requestId: number;
  durableEnqueuedAtMs: number;
}

function cloneConfig(config: ScenarioConfig): ScenarioConfig {
  const services = {} as ScenarioConfig['services'];
  for (const serviceId of SERVICE_IDS) {
    services[serviceId] = { ...config.services[serviceId] };
  }
  return {
    ...config,
    services,
    trafficWaves: config.trafficWaves.map((wave) => ({ ...wave })),
    incidents: config.incidents.map((incident) => ({ ...incident })),
  };
}

export function createSimulation(
  config: ScenarioConfig = BASE_CONFIG,
  { retainRequestHistory = true } = {},
): Simulation {
  const scenario = cloneConfig(config);
  const queue = new EventQueue<EngineEvent>();
  const random = {
    arrivals: createRandom(`${scenario.seed}:arrivals`),
    service: createRandom(`${scenario.seed}:service`),
    cache: createRandom(`${scenario.seed}:cache`),
    jitter: createRandom(`${scenario.seed}:jitter`),
  };
  const requests = new Map<number, MutableRequest>();
  const services = new Map<ServiceId, MutableService>();
  const occupancies = new Map<number, Occupancy>();
  const attemptRecords = new Map<number, AttemptRecord>();
  const fulfillmentJobs = new Map<number, FulfillmentJob>();
  const warmedCacheKeys = new Set<number>();
  const floodRandom = new Map(
    SERVICE_IDS.map((id) => [id, createRandom(`${scenario.seed}:flood:${id}`)]),
  );
  const retries = Object.fromEntries(
    EDGE_IDS.map((edgeId) => [edgeId, false]),
  ) as Record<EdgeId, boolean>;
  const breakersEnabled = Object.fromEntries(
    EDGE_IDS.map((edgeId) => [edgeId, false]),
  ) as Record<EdgeId, boolean>;
  const breakers = new Map<EdgeId, CircuitBreaker>(
    EDGE_IDS.map((edgeId) => [
      edgeId,
      new CircuitBreaker(scenario.breakerCooldownMs),
    ]),
  );
  const breakerGenerations = Object.fromEntries(
    EDGE_IDS.map((edgeId) => [edgeId, 0]),
  ) as Record<EdgeId, number>;
  const metrics: SimulationMetrics = {
    admittedCheckouts: 0,
    successfulCheckouts: 0,
    failedCheckouts: 0,
    successfulLatenciesMs: [],
    attempts: { gateway: 0, orders: 0, payments: 0, database: 0, queue: 0 },
    cacheHits: 0,
    cacheMisses: 0,
    databaseReads: 0,
    databaseWrites: 0,
    mitigationCostMs: 0,
    lastCostTimeMs: 0,
  };
  const events: EventRecord[] = [];
  const nextFloodArrivalMs = new Map<ServiceId, number | null>();
  let cacheEnabled = false;
  let cacheEpoch = 0;
  let activeMitigationCost = 0;
  let currentWaveRate = scenario.arrivalRatePerSecond;
  let nextCheckoutArrivalMs: number | null = null;
  let nextRequestId = 0;
  let nextEventId = 0;
  let nextAttemptToken = 0;
  let costRateStartedAtMs = 0;
  let timeMs = 0;
  let ended = false;

  for (const serviceId of SERVICE_IDS) {
    const instanceId = `${serviceId}-0` as InstanceId;
    services.set(serviceId, {
      id: serviceId,
      instances: new Map([
        [
          instanceId,
          { id: instanceId, crashed: false, inFlight: 0, completed: 0 },
        ],
      ]),
      waiting: [],
      durableWaiting: [],
      slowed: false,
      flooded: false,
      completed: 0,
      totalLatencyMs: 0,
      fulfillmentLagMs: null,
    });
    nextFloodArrivalMs.set(serviceId, null);
  }

  function service(serviceId: ServiceId): MutableService {
    return services.get(serviceId)!;
  }

  function checkoutEdge(request: MutableRequest): EdgeId | null {
    return request.kind === 'checkout'
      ? CHECKOUT_STAGES[request.stageIndex]?.edgeId
      : null;
  }

  function breakerLabel(edgeId: EdgeId): string {
    const [caller, dependency] = edgeId.split('-') as [ServiceId, ServiceId];
    return `${SERVICE_LABELS[caller]} → ${SERVICE_LABELS[dependency]}`;
  }

  function recordEvent(
    serviceId: ServiceId | null,
    kind: EventRecord['kind'],
    message: string,
  ): void {
    events.push({ id: nextEventId++, timeMs, serviceId, kind, message });
    if (events.length > 12) events.shift();
  }

  function finishBreakerCall(
    call: BreakerCall | null,
    succeeded: boolean,
  ): void {
    if (
      !call ||
      !breakersEnabled[call.edgeId] ||
      breakerGenerations[call.edgeId] !== call.generation
    )
      return;
    const breaker = breakers.get(call.edgeId)!;
    const previousState = breaker.state;
    breaker.finishCall(call.permit, succeeded, timeMs);
    if (breaker.state === previousState) return;
    const serviceId = CHECKOUT_STAGES.find(
      (stage) => stage.edgeId === call.edgeId,
    )!.serviceId;
    if (breaker.state === 'open') {
      recordEvent(
        serviceId,
        'breaker',
        `${breakerLabel(call.edgeId)} circuit ${call.permit.probe ? 'reopened after a failed probe' : 'opened after failures'}.`,
      );
      queue.push(timeMs + scenario.breakerCooldownMs, {
        kind: 'breaker-probe',
        edgeId: call.edgeId,
      });
    } else if (breaker.state === 'closed' && call.permit.probe) {
      recordEvent(
        serviceId,
        'breaker',
        `${breakerLabel(call.edgeId)} circuit closed after a successful probe.`,
      );
    }
  }

  function cancelBreakerCall(request: MutableRequest): void {
    const call = request.breakerCall;
    request.breakerCall = null;
    if (call?.permit.probe) finishBreakerCall(call, false);
  }

  function commitMitigationCost(atMs: number): void {
    metrics.mitigationCostMs +=
      activeMitigationCost * (atMs - costRateStartedAtMs);
    costRateStartedAtMs = atMs;
    metrics.lastCostTimeMs = atMs;
  }

  function currentMitigationCost(): number {
    return (
      metrics.mitigationCostMs +
      activeMitigationCost * (timeMs - costRateStartedAtMs)
    );
  }

  function updateCostClock(atMs: number): void {
    metrics.lastCostTimeMs = atMs;
  }

  function recomputeMitigationCost(): void {
    let replicaCount = 0;
    for (const serviceId of SERVICE_IDS) {
      if (service(serviceId).instances.has(`${serviceId}-1` as InstanceId))
        replicaCount += 1;
    }
    const retryCount = EDGE_IDS.filter((edgeId) => retries[edgeId]).length;
    const breakerCount = EDGE_IDS.filter(
      (edgeId) => breakersEnabled[edgeId],
    ).length;
    activeMitigationCost =
      replicaCount * MITIGATION_COSTS.replica +
      retryCount * MITIGATION_COSTS.retries +
      breakerCount * MITIGATION_COSTS.breaker +
      (cacheEnabled ? MITIGATION_COSTS.cache : 0);
  }

  function scheduleNextCheckout(fromMs: number): void {
    if (!(currentWaveRate > 0)) {
      nextCheckoutArrivalMs = null;
      return;
    }
    const atMs = fromMs + random.arrivals.exponential(currentWaveRate);
    nextCheckoutArrivalMs = atMs;
    queue.push(atMs, { kind: 'arrival', requestId: nextRequestId });
  }

  function scheduleNextFlood(serviceId: ServiceId, fromMs: number): void {
    if (!service(serviceId).flooded || !(scenario.floodRatePerSecond > 0)) {
      nextFloodArrivalMs.set(serviceId, null);
      return;
    }
    const atMs =
      fromMs +
      floodRandom.get(serviceId)!.exponential(scenario.floodRatePerSecond);
    nextFloodArrivalMs.set(serviceId, atMs);
    queue.push(atMs, {
      kind: 'arrival',
      requestId: nextRequestId,
      target: serviceId,
    });
  }

  function removeFromWaiting(request: MutableRequest): void {
    const waiting = service(request.serviceId).waiting;
    const index = waiting.indexOf(request);
    if (index >= 0) waiting.splice(index, 1);
  }

  function failRequest(request: MutableRequest, reason: string): void {
    if (request.status === 'failed' || request.status === 'succeeded') return;
    cancelBreakerCall(request);
    if (request.status === 'waiting') removeFromWaiting(request);
    request.status = 'failed';
    request.failureReason = reason;
    request.totalLatencyMs = timeMs - request.arrivedAtMs;
    if (request.kind === 'checkout') metrics.failedCheckouts += 1;
    if (!retainRequestHistory) requests.delete(request.id);
  }

  function succeedRequest(request: MutableRequest): void {
    if (request.status === 'failed' || request.status === 'succeeded') return;
    request.status = 'succeeded';
    request.failureReason = null;
    request.totalLatencyMs = timeMs - request.arrivedAtMs;
    if (request.kind === 'checkout') {
      metrics.successfulCheckouts += 1;
      if (retainRequestHistory || scenario.durationMs !== null) {
        metrics.successfulLatenciesMs.push(request.totalLatencyMs);
      }
    }
    if (!retainRequestHistory && !fulfillmentJobs.has(request.id))
      requests.delete(request.id);
  }

  function hasHealthyInstance(serviceId: ServiceId): boolean {
    return [...service(serviceId).instances.values()].some(
      (instance) => !instance.crashed,
    );
  }

  function selectInstance(serviceId: ServiceId): MutableInstance | null {
    const candidates = [...service(serviceId).instances.values()]
      .filter(
        (instance) =>
          !instance.crashed &&
          instance.inFlight < scenario.services[serviceId].capacity,
      )
      .sort(
        (left, right) =>
          left.inFlight - right.inFlight ||
          (left.id < right.id ? -1 : left.id > right.id ? 1 : 0),
      );
    return candidates[0] ?? null;
  }

  function durablyAcceptQueueRequest(request: MutableRequest): void {
    fulfillmentJobs.set(request.id, {
      requestId: request.id,
      durableEnqueuedAtMs: timeMs,
    });
    service('queue').durableWaiting.push(request);
    succeedRequest(request);
  }

  function admitDependency(request: MutableRequest): boolean {
    const edgeId = checkoutEdge(request);
    if (!edgeId || !breakersEnabled[edgeId]) return true;
    if (
      request.breakerCall?.edgeId === edgeId &&
      request.breakerCall.generation === breakerGenerations[edgeId]
    )
      return true;
    cancelBreakerCall(request);
    const permit = breakers.get(edgeId)!.beginCall(timeMs);
    if (!permit) {
      if (request.status !== 'succeeded') failRequest(request, 'breaker-open');
      return false;
    }
    request.breakerCall = {
      edgeId,
      permit,
      generation: breakerGenerations[edgeId],
    };
    return true;
  }

  function startQueued(serviceId: ServiceId): void {
    const mutableService = service(serviceId);
    if (serviceId === 'queue' && hasHealthyInstance(serviceId)) {
      let index = 0;
      while (index < mutableService.waiting.length) {
        const request = mutableService.waiting[index];
        if (request.status !== 'waiting') {
          mutableService.waiting.splice(index, 1);
          continue;
        }
        if (request.kind !== 'checkout') {
          index += 1;
          continue;
        }
        mutableService.waiting.splice(index, 1);
        if (request.deadlineAtMs <= timeMs) failRequest(request, 'deadline');
        else durablyAcceptQueueRequest(request);
      }
    }
    if (serviceId === 'queue') {
      while (mutableService.durableWaiting.length > 0) {
        const instance = selectInstance(serviceId);
        if (!instance) break;
        const request = mutableService.durableWaiting[0];
        if (!admitDependency(request)) break;
        mutableService.durableWaiting.shift();
        startAttempt(request, instance);
      }
    }
    while (mutableService.waiting.length > 0) {
      const request = mutableService.waiting[0];
      if (request.status !== 'waiting') {
        mutableService.waiting.shift();
        continue;
      }
      if (request.kind === 'checkout' && request.deadlineAtMs <= timeMs) {
        mutableService.waiting.shift();
        failRequest(request, 'deadline');
        continue;
      }
      if (serviceId === 'queue' && request.kind === 'checkout') break;
      const instance = selectInstance(serviceId);
      if (!instance) break;
      mutableService.waiting.shift();
      if (admitDependency(request)) startAttempt(request, instance);
    }
  }

  function startAttempt(
    request: MutableRequest,
    instance: MutableInstance,
  ): void {
    const serviceId = instance.id.slice(
      0,
      instance.id.lastIndexOf('-'),
    ) as ServiceId;
    const stage =
      request.kind === 'checkout' ? CHECKOUT_STAGES[request.stageIndex] : null;
    const durationMs = Math.round(
      scenario.services[serviceId].latencyMs *
        random.service.range(0.8, 1.2) *
        (service(serviceId).slowed ? scenario.slowMultiplier : 1),
    );
    const isDurableQueueCheckout =
      serviceId === 'queue' &&
      request.kind === 'checkout' &&
      fulfillmentJobs.has(request.id);
    if (!isDurableQueueCheckout) request.status = 'processing';
    request.startedAtMs = timeMs;
    request.attempt += 1;
    const token = nextAttemptToken++;
    request.activeAttemptToken = token;
    request.instanceId = instance.id;
    request.attemptedStages.push(serviceId);
    instance.inFlight += 1;
    metrics.attempts[serviceId] += 1;
    if (stage?.databaseOperation === 'read') metrics.databaseReads += 1;
    if (stage?.databaseOperation === 'write') metrics.databaseWrites += 1;

    occupancies.set(token, {
      requestId: request.id,
      token,
      instanceId: instance.id,
      serviceId,
    });
    attemptRecords.set(token, {
      requestId: request.id,
      attempt: request.attempt,
      stageIndex: request.stageIndex,
      token,
      instanceId: instance.id,
      serviceId,
      startedAtMs: timeMs,
      durationMs,
      databaseOperation: stage?.databaseOperation ?? null,
      cacheEpoch,
      breakerCall: request.breakerCall,
    });
    request.breakerCall = null;
    queue.push(timeMs + durationMs, {
      kind: 'service-complete',
      requestId: request.id,
      attempt: request.attempt,
      stageIndex: request.stageIndex,
      token,
      instanceId: instance.id,
      serviceId,
    });
    queue.push(timeMs + scenario.attemptTimeoutMs, {
      kind: 'attempt-timeout',
      requestId: request.id,
      attempt: request.attempt,
      stageIndex: request.stageIndex,
      token,
    });
  }

  function enqueueRequest(request: MutableRequest): void {
    const mutableService = service(request.serviceId);
    const waitingCount =
      mutableService.waiting.length + mutableService.durableWaiting.length;
    if (waitingCount >= scenario.services[request.serviceId].queueCapacity) {
      if (request.kind === 'checkout') failRequest(request, 'queue-full');
      else requests.delete(request.id);
      return;
    }
    if (!admitDependency(request)) return;
    request.status = 'waiting';
    request.instanceId = null;
    mutableService.waiting.push(request);
    startQueued(request.serviceId);
  }

  function enterCheckoutStage(request: MutableRequest): void {
    while (request.stageIndex < CHECKOUT_STAGES.length) {
      const stage = CHECKOUT_STAGES[request.stageIndex];
      request.serviceId = stage.serviceId;
      if (stage.databaseOperation === 'read' && cacheEnabled) {
        if (warmedCacheKeys.has(request.cacheKey)) {
          metrics.cacheHits += 1;
          request.stageIndex += 1;
          continue;
        }
        metrics.cacheMisses += 1;
      }
      enqueueRequest(request);
      return;
    }
    succeedRequest(request);
  }

  function advanceRequest(request: MutableRequest): void {
    if (request.kind === 'flood') {
      succeedRequest(request);
      return;
    }
    request.stageIndex += 1;
    request.attempt = 0;
    enterCheckoutStage(request);
  }

  function releaseOccupancy(completion: Occupancy): void {
    const occupancy = occupancies.get(completion.token);
    if (
      !occupancy ||
      occupancy.requestId !== completion.requestId ||
      occupancy.instanceId !== completion.instanceId ||
      occupancy.serviceId !== completion.serviceId
    )
      return;
    const instance = service(occupancy.serviceId).instances.get(
      occupancy.instanceId,
    );
    if (!instance || instance.inFlight <= 0) {
      throw new Error(`Invalid occupancy on ${occupancy.instanceId}.`);
    }
    instance.inFlight -= 1;
    occupancies.delete(occupancy.token);
    const request = requests.get(occupancy.requestId);
    if (request && request.activeAttemptToken === occupancy.token)
      request.instanceId = null;
  }

  function handleTransientFailure(
    request: MutableRequest,
    attempt: AttemptRecord,
    reason: string,
  ): void {
    if (request.activeAttemptToken !== attempt.token) return;
    request.activeAttemptToken = null;
    if (request.status !== 'processing') return;
    const edgeId = checkoutEdge(request);
    const delayMs = edgeId
      ? nextRetryDelayMs(
          request.attempt,
          scenario.retryBaseDelayMs,
          random.jitter.next,
        )
      : null;
    const retryAtMs = delayMs === null ? null : timeMs + delayMs;
    if (
      edgeId &&
      retries[edgeId] &&
      retryAtMs !== null &&
      retryAtMs < request.deadlineAtMs
    ) {
      request.status = 'retrying';
      queue.push(retryAtMs, {
        kind: 'retry',
        requestId: request.id,
        stageIndex: request.stageIndex,
      });
      return;
    }
    failRequest(request, reason);
  }

  function completeService(
    event: Extract<EngineEvent, { kind: 'service-complete' }>,
  ): void {
    const attempt = attemptRecords.get(event.token);
    if (!attempt) return;
    attemptRecords.delete(event.token);
    const mutableService = service(event.serviceId);
    mutableService.instances.get(event.instanceId)!.completed += 1;
    mutableService.completed += 1;
    mutableService.totalLatencyMs += timeMs - attempt.startedAtMs;
    const request = requests.get(event.requestId);
    const shouldAdvance =
      request?.status === 'processing' &&
      request.activeAttemptToken === event.token &&
      request.attempt === event.attempt &&
      request.stageIndex === event.stageIndex &&
      request.serviceId === event.serviceId;
    releaseOccupancy(event);
    finishBreakerCall(attempt.breakerCall, true);
    if (request?.activeAttemptToken === event.token)
      request.activeAttemptToken = null;
    if (
      shouldAdvance &&
      attempt.databaseOperation === 'read' &&
      cacheEnabled &&
      attempt.cacheEpoch === cacheEpoch
    ) {
      warmedCacheKeys.add(request.cacheKey);
    }
    if (event.serviceId === 'queue') {
      const job = fulfillmentJobs.get(event.requestId);
      if (job) {
        mutableService.fulfillmentLagMs = timeMs - job.durableEnqueuedAtMs;
        fulfillmentJobs.delete(event.requestId);
        if (!retainRequestHistory) requests.delete(event.requestId);
      }
    }
    if (shouldAdvance && request && event.serviceId !== 'queue')
      advanceRequest(request);
    startQueued(event.serviceId);
  }

  function requeueDurableFulfillment(request: MutableRequest): void {
    const durableWaiting = service('queue').durableWaiting;
    if (durableWaiting.includes(request)) return;
    durableWaiting.push(request);
    durableWaiting.sort((left, right) => {
      const leftJob = fulfillmentJobs.get(left.id)!;
      const rightJob = fulfillmentJobs.get(right.id)!;
      return (
        leftJob.durableEnqueuedAtMs - rightJob.durableEnqueuedAtMs ||
        left.id - right.id
      );
    });
  }

  function failInstanceCalls(
    instance: MutableInstance,
    serviceId: ServiceId,
  ): void {
    for (const occupancy of occupancies.values()) {
      if (occupancy.instanceId !== instance.id) continue;
      const request = requests.get(occupancy.requestId);
      const attempt = attemptRecords.get(occupancy.token);
      if (attempt) attemptRecords.delete(occupancy.token);
      releaseOccupancy(occupancy);
      if (attempt) finishBreakerCall(attempt.breakerCall, false);
      if (request && attempt) {
        if (request.status === 'processing')
          handleTransientFailure(request, attempt, 'instance-crashed');
        else if (request.activeAttemptToken === attempt.token)
          request.activeAttemptToken = null;
      }
      if (
        request &&
        serviceId === 'queue' &&
        request.status === 'succeeded' &&
        fulfillmentJobs.has(request.id)
      ) {
        requeueDurableFulfillment(request);
      }
    }
  }

  function crashInstance(
    serviceId: ServiceId,
    instanceId: InstanceId,
  ): boolean {
    if (!instanceId.startsWith(`${serviceId}-`)) {
      throw new Error(
        `Instance ${instanceId} does not belong to ${serviceId}.`,
      );
    }
    const instance = service(serviceId).instances.get(instanceId);
    if (!instance)
      throw new Error(`Unknown instance ${instanceId} for ${serviceId}.`);
    if (instance.crashed) return false;
    instance.crashed = true;
    failInstanceCalls(instance, serviceId);
    startQueued(serviceId);
    return true;
  }

  function crashService(serviceId: ServiceId): void {
    for (const instance of service(serviceId).instances.values()) {
      if (instance.crashed) continue;
      instance.crashed = true;
      failInstanceCalls(instance, serviceId);
    }
    startQueued(serviceId);
  }

  function createArrival(target?: ServiceId): void {
    const kind: RequestKind = target ? 'flood' : 'checkout';
    const serviceId = target ?? 'gateway';
    const id = nextRequestId++;
    const request: MutableRequest = {
      id,
      kind,
      stageIndex: 0,
      serviceId,
      status: 'waiting',
      attempt: 0,
      activeAttemptToken: null,
      breakerCall: null,
      arrivedAtMs: timeMs,
      startedAtMs: timeMs,
      deadlineAtMs: timeMs + scenario.overallDeadlineMs,
      instanceId: null,
      idempotencyKey: `${kind}-${id}`,
      cacheKey: kind === 'checkout' ? random.cache.pick(PRODUCT_CATALOG) : 0,
      failureReason: null,
      totalLatencyMs: null,
      attemptedStages: [],
    };
    requests.set(id, request);
    if (kind === 'checkout') {
      metrics.admittedCheckouts += 1;
      queue.push(timeMs + scenario.overallDeadlineMs, {
        kind: 'deadline',
        requestId: id,
      });
      enterCheckoutStage(request);
    } else {
      enqueueRequest(request);
    }
  }

  function processArrival(
    event: Extract<EngineEvent, { kind: 'arrival' }>,
  ): void {
    if (event.target) {
      if (
        !service(event.target).flooded ||
        nextFloodArrivalMs.get(event.target) !== timeMs
      )
        return;
      nextFloodArrivalMs.set(event.target, null);
      createArrival(event.target);
      scheduleNextFlood(event.target, timeMs);
      return;
    }
    if (nextCheckoutArrivalMs !== timeMs) return;
    nextCheckoutArrivalMs = null;
    createArrival();
    scheduleNextCheckout(timeMs);
  }

  function processEvent(event: EngineEvent): void {
    if (ended) return;
    switch (event.kind) {
      case 'arrival':
        processArrival(event);
        break;
      case 'attempt-timeout': {
        const request = requests.get(event.requestId);
        const attempt = attemptRecords.get(event.token);
        if (
          request?.kind === 'flood' &&
          attempt &&
          request.activeAttemptToken === event.token &&
          request.attempt === event.attempt &&
          request.stageIndex === event.stageIndex
        )
          failRequest(request, 'timeout');
        if (
          request?.kind === 'checkout' &&
          attempt &&
          request.activeAttemptToken === event.token &&
          request.attempt === event.attempt &&
          request.stageIndex === event.stageIndex &&
          !(
            attempt.serviceId === 'queue' &&
            request.status === 'succeeded' &&
            fulfillmentJobs.has(request.id)
          )
        ) {
          finishBreakerCall(attempt.breakerCall, false);
          attempt.breakerCall = null;
          handleTransientFailure(request, attempt, 'timeout');
          startQueued(attempt.serviceId);
        }
        break;
      }
      case 'service-complete':
        completeService(event);
        break;
      case 'deadline': {
        const request = requests.get(event.requestId);
        if (request?.kind === 'checkout') {
          if (
            request.status === 'processing' &&
            request.activeAttemptToken !== null
          ) {
            const attempt = attemptRecords.get(request.activeAttemptToken);
            if (attempt) {
              finishBreakerCall(attempt.breakerCall, false);
              attempt.breakerCall = null;
            }
          }
          failRequest(request, 'deadline');
        }
        break;
      }
      case 'retry': {
        const request = requests.get(event.requestId);
        if (
          request?.status === 'retrying' &&
          request.stageIndex === event.stageIndex
        ) {
          if (request.deadlineAtMs <= timeMs) failRequest(request, 'deadline');
          else enterCheckoutStage(request);
        }
        break;
      }
      case 'breaker-probe':
        if (breakersEnabled[event.edgeId]) {
          breakers.get(event.edgeId)!.advance(timeMs);
          if (
            event.edgeId === 'orders-queue' &&
            breakers.get(event.edgeId)!.state === 'half-open'
          )
            startQueued('queue');
        }
        break;
      case 'wave':
        currentWaveRate = event.ratePerSecond;
        scheduleNextCheckout(timeMs);
        break;
      case 'incident':
        if (event.incident === 'slow') {
          service(event.serviceId).slowed = true;
          recordEvent(
            event.serviceId,
            'incident',
            faultMessage(event.serviceId, 'slow'),
          );
        } else {
          crashService(event.serviceId);
          recordEvent(
            event.serviceId,
            'incident',
            faultMessage(event.serviceId, 'crash'),
          );
        }
        break;
      case 'end':
        ended = true;
        if (scenario.seed.startsWith('black-friday-')) {
          recordEvent(
            null,
            'challenge',
            'Black Friday ended. The final score uses the full run.',
          );
        }
        break;
    }
  }

  function requestSnapshot(request: MutableRequest): RequestSnapshot {
    const stage =
      request.kind === 'checkout' ? CHECKOUT_STAGES[request.stageIndex] : null;
    const status =
      !retainRequestHistory && fulfillmentJobs.has(request.id)
        ? request.activeAttemptToken === null
          ? 'waiting'
          : 'processing'
        : request.status;
    let progress = 0;
    if (status === 'succeeded' || status === 'failed') {
      progress = 1;
    } else if (status === 'processing') {
      const attempt =
        request.activeAttemptToken === null
          ? undefined
          : attemptRecords.get(request.activeAttemptToken);
      progress =
        attempt && attempt.durationMs > 0
          ? Math.min(
              1,
              Math.max(0, (timeMs - request.startedAtMs) / attempt.durationMs),
            )
          : 1;
    }
    return {
      id: request.id,
      idempotencyKey: request.idempotencyKey,
      kind: request.kind,
      serviceId: request.serviceId,
      edgeId:
        stage?.edgeId ??
        (request.kind === 'flood'
          ? (CHECKOUT_STAGES.find(
              (stage) => stage.serviceId === request.serviceId,
            )?.edgeId ?? null)
          : null),
      status,
      attempt: request.attempt,
      progress,
      failureReason: request.failureReason,
      totalLatencyMs: request.totalLatencyMs,
      attemptedStages: [...request.attemptedStages],
    };
  }

  function serviceHealth(mutableService: MutableService): Health {
    const instances = [...mutableService.instances.values()];
    if (instances.every((instance) => instance.crashed)) return 'down';
    if (mutableService.slowed || instances.some((instance) => instance.crashed))
      return 'degraded';
    return 'healthy';
  }

  function getSnapshot(): SimulationSnapshot {
    const serviceSnapshots = {} as Record<ServiceId, ServiceSnapshot>;
    for (const serviceId of SERVICE_IDS) {
      const mutableService = service(serviceId);
      const instances = [...mutableService.instances.values()]
        .sort((left, right) =>
          left.id < right.id ? -1 : left.id > right.id ? 1 : 0,
        )
        .map((instance) => ({ ...instance }));
      serviceSnapshots[serviceId] = {
        id: serviceId,
        health: serviceHealth(mutableService),
        slowed: mutableService.slowed,
        flooded: mutableService.flooded,
        queueDepth:
          mutableService.waiting.length + mutableService.durableWaiting.length,
        inFlight: instances.reduce(
          (total, instance) => total + instance.inFlight,
          0,
        ),
        completed: mutableService.completed,
        latencyMs:
          mutableService.completed > 0
            ? mutableService.totalLatencyMs / mutableService.completed
            : 0,
        fulfillmentLagMs: mutableService.fulfillmentLagMs,
        instances,
      };
    }
    const breakerSnapshots = {} as Record<
      EdgeId,
      'closed' | 'open' | 'half-open'
    >;
    for (const edgeId of EDGE_IDS)
      breakerSnapshots[edgeId] = breakers.get(edgeId)!.state;
    return {
      timeMs,
      running: !ended,
      ended,
      services: serviceSnapshots,
      requests: [...requests.values()]
        .sort((left, right) => left.id - right.id)
        .map(requestSnapshot),
      events: events.slice(-12).map((event) => ({ ...event })),
      retries: { ...retries },
      breakers: breakerSnapshots,
      breakersEnabled: { ...breakersEnabled },
      cacheEnabled,
      activeMitigationCost,
      metrics: {
        ...metrics,
        mitigationCostMs: currentMitigationCost(),
        successfulLatenciesMs: [...metrics.successfulLatenciesMs],
        attempts: { ...metrics.attempts },
      },
    };
  }

  function dispatch(action: SimulationAction): SimulationSnapshot {
    commitMitigationCost(timeMs);
    if (ended) return getSnapshot();
    switch (action.type) {
      case 'crash-instance':
        if (crashInstance(action.serviceId, action.instanceId)) {
          recordEvent(
            action.serviceId,
            'action',
            hasHealthyInstance(action.serviceId)
              ? `${action.instanceId} stopped. The surviving instance continues with less capacity.`
              : faultMessage(action.serviceId, 'crash'),
          );
        }
        break;
      case 'restore-service': {
        const mutableService = service(action.serviceId);
        const changed =
          mutableService.slowed ||
          mutableService.flooded ||
          [...mutableService.instances.values()].some(
            (instance) => instance.crashed,
          );
        if (changed) {
          mutableService.slowed = false;
          mutableService.flooded = false;
          nextFloodArrivalMs.set(action.serviceId, null);
          for (const instance of mutableService.instances.values())
            instance.crashed = false;
          recordEvent(
            action.serviceId,
            'action',
            faultMessage(action.serviceId, 'restore'),
          );
          startQueued(action.serviceId);
        }
        break;
      }
      case 'slow-service':
        if (service(action.serviceId).slowed !== action.enabled) {
          service(action.serviceId).slowed = action.enabled;
          recordEvent(
            action.serviceId,
            'action',
            action.enabled
              ? faultMessage(action.serviceId, 'slow')
              : `Disabled slow mode for ${SERVICE_LABELS[action.serviceId]}.`,
          );
        }
        break;
      case 'flood-service':
        if (service(action.serviceId).flooded !== action.enabled) {
          service(action.serviceId).flooded = action.enabled;
          if (action.enabled) scheduleNextFlood(action.serviceId, timeMs);
          else nextFloodArrivalMs.set(action.serviceId, null);
          recordEvent(
            action.serviceId,
            'action',
            action.enabled
              ? faultMessage(action.serviceId, 'flood')
              : `Disabled flood traffic for ${SERVICE_LABELS[action.serviceId]}.`,
          );
        }
        break;
      case 'set-retries':
        if (retries[action.edgeId] !== action.enabled) {
          retries[action.edgeId] = action.enabled;
          recordEvent(
            null,
            'action',
            `${action.enabled ? 'Enabled' : 'Disabled'} retries on ${action.edgeId}.`,
          );
        }
        break;
      case 'set-breaker':
        if (breakersEnabled[action.edgeId] !== action.enabled) {
          breakersEnabled[action.edgeId] = action.enabled;
          breakerGenerations[action.edgeId] += 1;
          breakers.get(action.edgeId)!.reset();
          recordEvent(
            null,
            'action',
            `${action.enabled ? 'Enabled' : 'Disabled'} breaker on ${action.edgeId}.`,
          );
          if (action.edgeId === 'orders-queue') startQueued('queue');
        }
        break;
      case 'set-cache':
        if (cacheEnabled !== action.enabled) {
          cacheEnabled = action.enabled;
          cacheEpoch += 1;
          warmedCacheKeys.clear();
          recordEvent(
            null,
            'action',
            `${action.enabled ? 'Enabled' : 'Disabled'} cache.`,
          );
        }
        break;
      case 'add-replica': {
        const instanceId = `${action.serviceId}-1` as InstanceId;
        const mutableService = service(action.serviceId);
        if (!mutableService.instances.has(instanceId)) {
          mutableService.instances.set(instanceId, {
            id: instanceId,
            crashed: false,
            inFlight: 0,
            completed: 0,
          });
          recordEvent(action.serviceId, 'action', `Added ${instanceId}.`);
          startQueued(action.serviceId);
        }
        break;
      }
      case 'remove-replica': {
        const instanceId = `${action.serviceId}-1` as InstanceId;
        const mutableService = service(action.serviceId);
        const instance = mutableService.instances.get(instanceId);
        if (instance) {
          failInstanceCalls(instance, action.serviceId);
          mutableService.instances.delete(instanceId);
          recordEvent(action.serviceId, 'action', `Removed ${instanceId}.`);
          startQueued(action.serviceId);
        }
        break;
      }
    }
    recomputeMitigationCost();
    return getSnapshot();
  }

  function advanceTo(targetMs: number): SimulationSnapshot {
    targetMs = Math.floor(targetMs);
    if (targetMs < timeMs)
      throw new Error('Simulation time cannot move backward.');
    const boundedTargetMs = Math.min(targetMs, scenario.durationMs ?? targetMs);
    while (queue.peek() && queue.peek()!.timeMs <= boundedTargetMs) {
      const event = queue.pop()!;
      timeMs = event.timeMs;
      updateCostClock(timeMs);
      processEvent(event.value);
    }
    timeMs = boundedTargetMs;
    updateCostClock(timeMs);
    return getSnapshot();
  }

  for (const wave of scenario.trafficWaves) {
    queue.push(wave.atMs, { kind: 'wave', ratePerSecond: wave.ratePerSecond });
  }
  for (const incident of scenario.incidents) {
    queue.push(incident.atMs, {
      kind: 'incident',
      serviceId: incident.serviceId,
      incident: incident.kind,
    });
  }
  if (scenario.durationMs !== null) {
    if (scenario.seed.startsWith('black-friday-')) {
      recordEvent(
        null,
        'challenge',
        `Black Friday started with seed ${scenario.seed}.`,
      );
    }
    queue.push(scenario.durationMs, { kind: 'end' });
  }
  scheduleNextCheckout(0);

  return { getSnapshot, advanceTo, dispatch };
}
