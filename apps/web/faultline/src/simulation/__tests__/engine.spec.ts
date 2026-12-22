import { BLACK_FRIDAY_CONFIG, BASE_CONFIG, MITIGATION_COSTS } from '../config';
import { createSimulation } from '../engine';
import type { ScenarioConfig, ServiceId } from '../types';

function config(
  overrides: Partial<typeof BASE_CONFIG> = {},
): typeof BASE_CONFIG {
  return { ...BASE_CONFIG, seed: 'engine-test', ...overrides };
}

function serviceConfig(
  overrides: Partial<
    Record<ServiceId, ScenarioConfig['services'][ServiceId]>
  > = {},
): ScenarioConfig['services'] {
  return {
    gateway: { capacity: 1, latencyMs: 0, queueCapacity: 8 },
    orders: { capacity: 1, latencyMs: 0, queueCapacity: 8 },
    payments: { capacity: 1, latencyMs: 0, queueCapacity: 8 },
    database: { capacity: 2, latencyMs: 0, queueCapacity: 8 },
    queue: { capacity: 1, latencyMs: 0, queueCapacity: 8 },
    ...overrides,
  };
}

describe('simulation request lifecycle', () => {
  it('admits and completes real multi-stage checkouts', () => {
    const simulation = createSimulation(config());
    const snapshot = simulation.advanceTo(5_000);

    expect(snapshot.metrics.admittedCheckouts).toBeGreaterThan(10);
    expect(snapshot.metrics.successfulCheckouts).toBeGreaterThan(0);
    expect(snapshot.metrics.failedCheckouts).toBe(0);
    expect(snapshot.services.payments.completed).toBeGreaterThan(0);
    expect(snapshot.services.database.completed).toBeGreaterThan(
      snapshot.services.payments.completed,
    );
    expect(
      snapshot.requests.every((request) => request.status !== 'failed'),
    ).toBe(true);
  });

  it('rejects excess work when a finite waiting queue is full', () => {
    const simulation = createSimulation(
      config({
        arrivalRatePerSecond: 40,
        services: {
          ...BASE_CONFIG.services,
          payments: { capacity: 1, latencyMs: 1_000, queueCapacity: 1 },
        },
      }),
    );

    const snapshot = simulation.advanceTo(2_000);
    expect(snapshot.metrics.failedCheckouts).toBeGreaterThan(0);
    expect(snapshot.services.payments.queueDepth).toBeLessThanOrEqual(1);
  });

  it('replays the same seed and action timestamps exactly', () => {
    const first = createSimulation(BLACK_FRIDAY_CONFIG);
    const second = createSimulation(BLACK_FRIDAY_CONFIG);

    first.advanceTo(24_000);
    second.advanceTo(24_000);
    first.dispatch({ type: 'set-cache', enabled: true });
    second.dispatch({ type: 'set-cache', enabled: true });

    expect(first.advanceTo(90_000)).toEqual(second.advanceTo(90_000));
  });

  it('never moves backward and stops at the scenario end', () => {
    const simulation = createSimulation(BLACK_FRIDAY_CONFIG);
    simulation.advanceTo(90_000);
    expect(simulation.advanceTo(100_000).timeMs).toBe(90_000);
    expect(simulation.getSnapshot().ended).toBe(true);
    expect(() => simulation.advanceTo(20_000)).toThrow(
      'Simulation time cannot move backward.',
    );
  });

  it('keeps checkout arrival offers independent from cache actions', () => {
    const first = createSimulation(config());
    const second = createSimulation(config());
    second.dispatch({ type: 'set-cache', enabled: true });

    const firstSnapshot = first.advanceTo(5_000);
    const secondSnapshot = second.advanceTo(5_000);

    expect(secondSnapshot.metrics.admittedCheckouts).toBe(
      firstSnapshot.metrics.admittedCheckouts,
    );
    expect(
      secondSnapshot.requests.map((request) => [request.id, request.kind]),
    ).toEqual(
      firstSnapshot.requests.map((request) => [request.id, request.kind]),
    );
  });
});

describe('capacity and completion accounting', () => {
  it('records Queue success at durable admission and completes fulfillment separately', () => {
    const simulation = createSimulation(
      config({
        arrivalRatePerSecond: 1,
        overallDeadlineMs: 5_000,
        services: serviceConfig({
          queue: { capacity: 1, latencyMs: 400, queueCapacity: 8 },
        }),
      }),
    );

    const admitted = simulation.advanceTo(855);
    expect(admitted.metrics.admittedCheckouts).toBe(1);
    expect(admitted.metrics.successfulCheckouts).toBe(1);
    expect(admitted.metrics.failedCheckouts).toBe(0);
    expect(admitted.requests[0]).toMatchObject({
      status: 'succeeded',
      serviceId: 'queue',
      totalLatencyMs: 0,
    });
    expect(admitted.services.queue.inFlight).toBe(1);
    expect(admitted.services.queue.completed).toBe(0);
    expect(admitted.services.queue.fulfillmentLagMs).toBeNull();

    const fulfilled = simulation.advanceTo(1_340);
    expect(fulfilled.metrics.successfulCheckouts).toBe(1);
    expect(fulfilled.services.queue.inFlight).toBe(0);
    expect(fulfilled.services.queue.completed).toBe(1);
    expect(fulfilled.services.queue.fulfillmentLagMs).toBeGreaterThan(0);
  });

  it('holds undurable Queue admissions during an outage until restoration', () => {
    const simulation = createSimulation(
      config({
        arrivalRatePerSecond: 1,
        overallDeadlineMs: 5_000,
        services: serviceConfig(),
      }),
    );
    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'queue',
      instanceId: 'queue-0',
    });

    const waiting = simulation.advanceTo(855);
    expect(waiting.metrics.successfulCheckouts).toBe(0);
    expect(waiting.services.queue.queueDepth).toBe(1);
    expect(waiting.requests[0].status).toBe('waiting');

    const restored = simulation.advanceTo(1_000);
    simulation.dispatch({ type: 'restore-service', serviceId: 'queue' });
    const accepted = simulation.getSnapshot();
    expect(restored.metrics.successfulCheckouts).toBe(0);
    expect(accepted.metrics.successfulCheckouts).toBe(1);
    expect(accepted.metrics.failedCheckouts).toBe(0);
    expect(accepted.services.queue.queueDepth).toBe(0);
    expect(accepted.requests[0].totalLatencyMs).toBe(145);
  });

  it('fails a deadline once and releases its timed-out occupancy on late completion', () => {
    const simulation = createSimulation(
      config({
        arrivalRatePerSecond: 1,
        overallDeadlineMs: 100,
        attemptTimeoutMs: 10_000,
        services: serviceConfig({
          gateway: { capacity: 1, latencyMs: 1_000, queueCapacity: 8 },
        }),
      }),
    );

    const expired = simulation.advanceTo(1_000);
    expect(expired.metrics.failedCheckouts).toBe(1);
    expect(expired.requests[0]).toMatchObject({
      status: 'failed',
      failureReason: 'deadline',
    });
    expect(expired.services.gateway.inFlight).toBe(1);

    const completed = simulation.advanceTo(1_900);
    expect(
      completed.requests.find((request) => request.id === 0),
    ).toMatchObject({
      status: 'failed',
      failureReason: 'deadline',
    });
    expect(completed.metrics.failedCheckouts).toBe(2);
    expect(completed.services.gateway.inFlight).toBe(0);
    expect(completed.services.gateway.queueDepth).toBe(0);
    expect(completed.services.gateway.instances[0].inFlight).toBe(0);
  });

  it('does not release crashed occupancy again when completion arrives', () => {
    const simulation = createSimulation(
      config({
        arrivalRatePerSecond: 1,
        overallDeadlineMs: 10_000,
        attemptTimeoutMs: 10_000,
        services: serviceConfig({
          gateway: { capacity: 1, latencyMs: 1_000, queueCapacity: 8 },
        }),
      }),
    );
    simulation.advanceTo(855);
    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'gateway',
      instanceId: 'gateway-0',
    });

    expect(simulation.getSnapshot().services.gateway.inFlight).toBe(0);
    const completed = simulation.advanceTo(1_900);
    expect(completed.services.gateway.inFlight).toBe(0);
    expect(completed.services.gateway.instances[0].inFlight).toBe(0);
    expect(completed.requests.find((request) => request.id === 0)?.status).toBe(
      'failed',
    );
  });

  it('does not count rejected flood work as admitted or failed checkouts', () => {
    const simulation = createSimulation(
      config({
        arrivalRatePerSecond: 1,
        floodRatePerSecond: 1_000,
        services: serviceConfig({
          payments: { capacity: 1, latencyMs: 1_000, queueCapacity: 1 },
        }),
      }),
    );
    simulation.dispatch({
      type: 'flood-service',
      serviceId: 'payments',
      enabled: true,
    });

    const snapshot = simulation.advanceTo(100);
    expect(snapshot.metrics.admittedCheckouts).toBe(0);
    expect(snapshot.metrics.failedCheckouts).toBe(0);
    expect(snapshot.metrics.attempts.payments).toBe(1);
    expect(snapshot.services.payments.queueDepth).toBeLessThanOrEqual(1);
  });
});

describe('actions and snapshots', () => {
  it('applies idempotent replica and mitigation transitions', () => {
    const simulation = createSimulation(config());
    simulation.dispatch({ type: 'add-replica', serviceId: 'payments' });
    simulation.dispatch({ type: 'add-replica', serviceId: 'payments' });
    simulation.dispatch({ type: 'set-cache', enabled: true });
    simulation.dispatch({ type: 'set-cache', enabled: true });
    simulation.dispatch({
      type: 'set-retries',
      edgeId: 'orders-payments',
      enabled: true,
    });
    simulation.dispatch({
      type: 'set-breaker',
      edgeId: 'orders-payments',
      enabled: true,
    });

    let snapshot = simulation.getSnapshot();
    expect(
      snapshot.services.payments.instances.map((instance) => instance.id),
    ).toEqual(['payments-0', 'payments-1']);
    expect(snapshot.activeMitigationCost).toBe(
      MITIGATION_COSTS.replica +
        MITIGATION_COSTS.cache +
        MITIGATION_COSTS.retries +
        MITIGATION_COSTS.breaker,
    );
    expect(() =>
      simulation.dispatch({
        type: 'crash-instance',
        serviceId: 'gateway',
        instanceId: 'payments-0',
      }),
    ).toThrow('does not belong');

    simulation.dispatch({ type: 'remove-replica', serviceId: 'payments' });
    simulation.dispatch({ type: 'remove-replica', serviceId: 'payments' });
    snapshot = simulation.getSnapshot();
    expect(
      snapshot.services.payments.instances.map((instance) => instance.id),
    ).toEqual(['payments-0']);
  });

  it('returns detached snapshots with fresh nested arrays and records', () => {
    const simulation = createSimulation(
      config({
        arrivalRatePerSecond: 1,
        services: serviceConfig(),
      }),
    );
    simulation.advanceTo(855);
    const original = simulation.getSnapshot();
    const expected = structuredClone(original);

    original.requests[0].status = 'failed';
    original.requests[0].attemptedStages.push('payments');
    original.services.gateway.instances[0].inFlight = 99;
    original.metrics.attempts.gateway = 99;
    original.metrics.successfulLatenciesMs.push(99);
    original.events.push({
      id: 99,
      timeMs: 99,
      serviceId: null,
      kind: 'system',
      message: 'external mutation',
    });

    expect(simulation.getSnapshot()).toEqual(expected);
  });
});
