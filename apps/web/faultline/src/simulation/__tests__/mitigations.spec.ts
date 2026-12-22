import { BASE_CONFIG, MITIGATION_COSTS } from '../config';
import { createSimulation } from '../engine';
import type { ScenarioConfig } from '../types';

const retryConfig = {
  ...BASE_CONFIG,
  seed: 'retry-integration',
  arrivalRatePerSecond: 2,
  overallDeadlineMs: 5_000,
  attemptTimeoutMs: 50,
  services: {
    ...BASE_CONFIG.services,
    orders: { capacity: 1, latencyMs: 500, queueCapacity: 20 },
  },
};

function singleCheckoutConfig(overrides: Partial<ScenarioConfig> = {}) {
  return {
    ...retryConfig,
    arrivalRatePerSecond: 1,
    trafficWaves: [{ atMs: 1_000, ratePerSecond: 0 }],
    services: {
      ...retryConfig.services,
      gateway: { capacity: 1, latencyMs: 0, queueCapacity: 20 },
    },
    ...overrides,
  };
}

describe('retry integration', () => {
  it('caps attempts, amplifies real dependency load, and preserves idempotency keys', () => {
    const plain = createSimulation(retryConfig);
    const retried = createSimulation(retryConfig);
    retried.dispatch({ type: 'set-retries', edgeId: 'gateway-orders', enabled: true });

    const plainSnapshot = plain.advanceTo(2_000);
    const retriedSnapshot = retried.advanceTo(2_000);
    expect(retriedSnapshot.metrics.attempts.orders).toBeGreaterThan(
      plainSnapshot.metrics.attempts.orders,
    );
    expect(Math.max(...retriedSnapshot.requests.map((request) => request.attempt))).toBeLessThanOrEqual(3);

    const checkoutIds = retriedSnapshot.requests
      .filter((request) => request.kind === 'checkout')
      .map((request) => request.id);
    expect(new Set(checkoutIds).size).toBe(checkoutIds.length);
    expect(retriedSnapshot.metrics.admittedCheckouts).toBe(
      plainSnapshot.metrics.admittedCheckouts,
    );
    for (const request of retriedSnapshot.requests) {
      expect(request.idempotencyKey).toBe(`checkout-${request.id}`);
    }
  });

  it('does not schedule a retry beyond the original deadline', () => {
    const simulation = createSimulation(
      singleCheckoutConfig({
        seed: 'retry-deadline',
        overallDeadlineMs: 120,
        retryBaseDelayMs: 1_000,
      }),
    );
    simulation.dispatch({
      type: 'set-retries',
      edgeId: 'gateway-orders',
      enabled: true,
    });

    const snapshot = simulation.advanceTo(1_200);
    expect(snapshot.requests[0]).toMatchObject({
      id: 0,
      serviceId: 'orders',
      status: 'failed',
      attempt: 1,
      failureReason: 'timeout',
    });
    expect(snapshot.metrics).toMatchObject({
      admittedCheckouts: 1,
      failedCheckouts: 1,
    });
    expect(snapshot.metrics.attempts.orders).toBe(1);
  });

  it('ignores timed-out completions after retries and releases occupancy exactly once', () => {
    const simulation = createSimulation(
      singleCheckoutConfig({
        seed: 'engine-test',
        retryBaseDelayMs: 1,
      }),
    );
    simulation.dispatch({
      type: 'set-retries',
      edgeId: 'gateway-orders',
      enabled: true,
    });

    const snapshot = simulation.advanceTo(2_000);
    expect(snapshot.requests[0]).toMatchObject({
      id: 0,
      serviceId: 'orders',
      status: 'failed',
      attempt: 3,
      failureReason: 'timeout',
    });
    expect(snapshot.metrics.attempts.orders).toBe(3);
    expect(snapshot.metrics.failedCheckouts).toBe(1);
    expect(snapshot.services.orders).toMatchObject({
      inFlight: 0,
      completed: 0,
    });
  });

  it('does not let a crashed attempt completion finish its newer retry', () => {
    const config = singleCheckoutConfig({
      seed: 'engine-test',
      attemptTimeoutMs: 5_000,
      retryBaseDelayMs: 1,
    });
    const reference = createSimulation(config);
    reference.advanceTo(855);
    let completionAtMs = 855;
    while (reference.getSnapshot().requests[0]?.serviceId === 'orders') {
      completionAtMs += 1;
      reference.advanceTo(completionAtMs);
    }

    const simulation = createSimulation(config);
    simulation.dispatch({
      type: 'set-retries',
      edgeId: 'gateway-orders',
      enabled: true,
    });
    simulation.advanceTo(855);
    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'orders',
      instanceId: 'orders-0',
    });
    simulation.dispatch({ type: 'restore-service', serviceId: 'orders' });
    const snapshot = simulation.advanceTo(completionAtMs);

    expect(snapshot.requests[0]).toMatchObject({
      serviceId: 'orders',
      status: 'processing',
      attempt: 2,
    });
    expect(snapshot.metrics.attempts.orders).toBe(2);
    expect(snapshot.services.orders).toMatchObject({
      inFlight: 1,
      completed: 0,
    });
  });
});

describe('circuit breaker integration', () => {
  it('rejects open-circuit calls without dependency attempts or retries', () => {
    const simulation = createSimulation({
      ...BASE_CONFIG,
      seed: 'breaker-open-integration',
      arrivalRatePerSecond: 20,
      overallDeadlineMs: 5_000,
      attemptTimeoutMs: 20,
      retryBaseDelayMs: 1,
      breakerCooldownMs: 10_000,
      services: {
        ...BASE_CONFIG.services,
        gateway: { capacity: 32, latencyMs: 0, queueCapacity: 100 },
        orders: { capacity: 20, latencyMs: 500, queueCapacity: 100 },
      },
    });
    simulation.dispatch({
      type: 'set-retries',
      edgeId: 'gateway-orders',
      enabled: true,
    });
    simulation.dispatch({
      type: 'set-breaker',
      edgeId: 'gateway-orders',
      enabled: true,
    });

    const opened = simulation.advanceTo(1_000);
    expect(opened.breakers['gateway-orders']).toBe('open');
    const attemptsAtOpen = opened.metrics.attempts.orders;
    const rejected = simulation.advanceTo(1_100);

    expect(rejected.metrics.attempts.orders).toBe(attemptsAtOpen);
    expect(
      rejected.requests.some((request) => request.failureReason === 'breaker-open'),
    ).toBe(true);
    expect(rejected.requests.every((request) => request.attempt <= 3)).toBe(true);

    const disabled = simulation.dispatch({
      type: 'set-breaker',
      edgeId: 'gateway-orders',
      enabled: false,
    });
    expect(disabled.breakers['gateway-orders']).toBe('closed');
    expect(disabled.breakersEnabled['gateway-orders']).toBe(false);
    expect(disabled.activeMitigationCost).toBe(MITIGATION_COSTS.retries);
    expect(disabled.metrics.attempts.orders).toBe(attemptsAtOpen);
  });

  it('advances to half-open on schedule and closes after a successful probe', () => {
    const simulation = createSimulation({
      ...BASE_CONFIG,
      seed: 'breaker-recovery-integration',
      arrivalRatePerSecond: 20,
      overallDeadlineMs: 10_000,
      attemptTimeoutMs: 50,
      slowMultiplier: 100,
      breakerCooldownMs: 2_000,
      trafficWaves: [
        { atMs: 1_000, ratePerSecond: 0 },
        { atMs: 3_000, ratePerSecond: 20 },
      ],
      services: {
        ...BASE_CONFIG.services,
        gateway: { capacity: 32, latencyMs: 0, queueCapacity: 100 },
        orders: { capacity: 20, latencyMs: 10, queueCapacity: 100 },
      },
    });
    simulation.dispatch({
      type: 'set-breaker',
      edgeId: 'gateway-orders',
      enabled: true,
    });
    simulation.dispatch({ type: 'slow-service', serviceId: 'orders', enabled: true });

    const opened = simulation.advanceTo(1_000);
    expect(opened.breakers['gateway-orders']).toBe('open');
    simulation.dispatch({ type: 'slow-service', serviceId: 'orders', enabled: false });

    const halfOpen = simulation.advanceTo(3_000);
    expect(halfOpen.breakers['gateway-orders']).toBe('half-open');
    const recovered = simulation.advanceTo(4_000);
    expect(recovered.breakers['gateway-orders']).toBe('closed');
    expect(recovered.events).toContainEqual(
      expect.objectContaining({
        kind: 'breaker',
        message: 'Gateway → Orders circuit closed after a successful probe.',
      }),
    );
  });
});
