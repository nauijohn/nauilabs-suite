import { BASE_CONFIG } from '../config';
import { createSimulation } from '../engine';
import type { ScenarioConfig, ServiceConfig, ServiceId } from '../types';

function config(overrides: Partial<ScenarioConfig> = {}): ScenarioConfig {
  return { ...BASE_CONFIG, seed: 'fault-test', ...overrides };
}

function serviceConfig(
  overrides: Partial<Record<ServiceId, ServiceConfig>> = {},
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

describe('fault injection', () => {
  it('crashes the only payments instance and recovers without resetting traffic', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, seed: 'crash' });
    simulation.advanceTo(500);
    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'payments',
      instanceId: 'payments-0',
    });

    expect(simulation.getSnapshot().services.payments.health).toBe('down');
    const down = simulation.advanceTo(4_000);
    expect(down.metrics.failedCheckouts).toBeGreaterThan(0);
    expect(
      down.events.some((event) => event.message.includes('Payments stopped')),
    ).toBe(true);

    simulation.dispatch({ type: 'restore-service', serviceId: 'payments' });
    const recovered = simulation.advanceTo(10_000);
    expect(recovered.services.payments.health).toBe('healthy');
    expect(recovered.metrics.successfulCheckouts).toBeGreaterThan(
      down.metrics.successfulCheckouts,
    );
  });

  it('forms queues under slowdown and adds competing load under flood', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, seed: 'slow-flood' });
    simulation.dispatch({
      type: 'slow-service',
      serviceId: 'database',
      enabled: true,
    });
    simulation.dispatch({
      type: 'flood-service',
      serviceId: 'database',
      enabled: true,
    });

    const loaded = simulation.advanceTo(2_000);
    expect(loaded.services.database.slowed).toBe(true);
    expect(loaded.services.database.flooded).toBe(true);
    expect(loaded.services.database.queueDepth).toBeGreaterThan(0);

    simulation.dispatch({
      type: 'flood-service',
      serviceId: 'database',
      enabled: false,
    });
    simulation.dispatch({ type: 'restore-service', serviceId: 'database' });
    expect(simulation.getSnapshot().services.database.flooded).toBe(false);
  });

  it('keeps caller deadlines independent from server completion', () => {
    const simulation = createSimulation({
      ...BASE_CONFIG,
      seed: 'deadline',
      overallDeadlineMs: 100,
      trafficWaves: [{ atMs: 1_000, ratePerSecond: 0 }],
      services: {
        ...BASE_CONFIG.services,
        gateway: { capacity: 1, latencyMs: 500, queueCapacity: 10 },
      },
    });

    const snapshot = simulation.advanceTo(2_000);
    expect(snapshot.metrics.failedCheckouts).toBeGreaterThan(0);
    expect(snapshot.services.gateway.inFlight).toBe(0);
  });

  it('fails crashed logical attempts once and ignores their late completion', () => {
    const simulation = createSimulation(
      config({
        seed: 'engine-test',
        arrivalRatePerSecond: 1,
        overallDeadlineMs: 10_000,
        attemptTimeoutMs: 10_000,
        trafficWaves: [{ atMs: 1_000, ratePerSecond: 0 }],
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

    const crashed = simulation.getSnapshot();
    expect(crashed.requests[0]).toMatchObject({
      status: 'failed',
      failureReason: 'instance-crashed',
    });
    expect(crashed.metrics.failedCheckouts).toBe(1);
    expect(crashed.services.gateway.inFlight).toBe(0);

    const completed = simulation.advanceTo(1_900);
    expect(completed.metrics.failedCheckouts).toBe(1);
    expect(completed.services.gateway).toMatchObject({
      inFlight: 0,
      completed: 0,
    });
  });

  it('requeues durable Queue fulfillment after a crash and ignores stale completion', () => {
    const simulation = createSimulation(
      config({
        seed: 'race-3',
        arrivalRatePerSecond: 1,
        overallDeadlineMs: 10_000,
        attemptTimeoutMs: 10_000,
        trafficWaves: [{ atMs: 1_000, ratePerSecond: 0 }],
        services: serviceConfig({
          queue: { capacity: 1, latencyMs: 1_000, queueCapacity: 8 },
        }),
      }),
    );
    simulation.advanceTo(855);
    expect(simulation.getSnapshot().requests[0].status).toBe('succeeded');

    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'queue',
      instanceId: 'queue-0',
    });
    expect(simulation.getSnapshot().services.queue).toMatchObject({
      inFlight: 0,
      queueDepth: 1,
      completed: 0,
    });

    simulation.dispatch({ type: 'restore-service', serviceId: 'queue' });
    const restarted = simulation.getSnapshot();
    expect(restarted.metrics.successfulCheckouts).toBe(1);
    expect(restarted.metrics.failedCheckouts).toBe(0);
    expect(restarted.metrics.attempts.queue).toBe(2);
    expect(restarted.services.queue).toMatchObject({
      inFlight: 1,
      queueDepth: 0,
      completed: 0,
    });

    const afterStaleCompletion = simulation.advanceTo(1_700);
    expect(afterStaleCompletion.metrics.successfulCheckouts).toBe(1);
    expect(afterStaleCompletion.services.queue).toMatchObject({
      inFlight: 1,
      completed: 0,
      fulfillmentLagMs: null,
    });

    const fulfilled = simulation.advanceTo(1_800);
    expect(fulfilled.metrics.successfulCheckouts).toBe(1);
    expect(fulfilled.metrics.failedCheckouts).toBe(0);
    expect(fulfilled.services.queue).toMatchObject({
      inFlight: 0,
      queueDepth: 0,
      completed: 1,
    });
    expect(fulfilled.services.queue.fulfillmentLagMs).toBeGreaterThan(0);
  });

  it('preserves original deadlines for checkouts awaiting durable Queue admission', () => {
    const simulation = createSimulation(
      config({
        seed: 'engine-test',
        arrivalRatePerSecond: 1,
        overallDeadlineMs: 500,
        trafficWaves: [{ atMs: 1_000, ratePerSecond: 0 }],
        services: serviceConfig(),
      }),
    );
    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'queue',
      instanceId: 'queue-0',
    });

    const expired = simulation.advanceTo(1_400);
    expect(expired.requests[0]).toMatchObject({
      status: 'failed',
      failureReason: 'deadline',
    });
    expect(expired.metrics.successfulCheckouts).toBe(0);
    expect(expired.services.queue.queueDepth).toBe(0);

    simulation.dispatch({ type: 'restore-service', serviceId: 'queue' });
    expect(simulation.getSnapshot().metrics.successfulCheckouts).toBe(0);
    expect(simulation.getSnapshot().services.queue.inFlight).toBe(0);
  });

  it('keeps accepted flood work after restore stops future flood arrivals', () => {
    const simulation = createSimulation(
      config({
        arrivalRatePerSecond: 0,
        floodRatePerSecond: 1_000,
        services: serviceConfig({
          payments: { capacity: 1, latencyMs: 100, queueCapacity: 8 },
        }),
      }),
    );
    simulation.dispatch({
      type: 'flood-service',
      serviceId: 'payments',
      enabled: true,
    });
    const flooded = simulation.advanceTo(3);
    const acceptedIds = flooded.requests.map((request) => request.id);
    expect(acceptedIds.length).toBeGreaterThan(1);

    simulation.dispatch({ type: 'restore-service', serviceId: 'payments' });
    const recovered = simulation.advanceTo(2_000);
    expect(recovered.services.payments.flooded).toBe(false);
    expect(recovered.requests.map((request) => request.id)).toEqual(
      acceptedIds,
    );
    expect(
      recovered.requests.every(
        (request) => request.kind === 'flood' && request.status === 'succeeded',
      ),
    ).toBe(true);
    expect(recovered.metrics.admittedCheckouts).toBe(0);
    expect(recovered.metrics.successfulCheckouts).toBe(0);
    expect(recovered.metrics.failedCheckouts).toBe(0);
  });

  it('uses exact causal messages for fault actions', () => {
    const simulation = createSimulation(config({ arrivalRatePerSecond: 0 }));
    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'payments',
      instanceId: 'payments-0',
    });
    simulation.dispatch({
      type: 'slow-service',
      serviceId: 'database',
      enabled: true,
    });
    simulation.dispatch({
      type: 'flood-service',
      serviceId: 'queue',
      enabled: true,
    });
    const restored = simulation.dispatch({
      type: 'restore-service',
      serviceId: 'database',
    });

    expect(restored.events.map((event) => event.message)).toEqual([
      'Payments stopped. Callers are waiting, and their deadlines are still running.',
      'Database is slow. Work occupies capacity longer and queues can grow.',
      'Queue is flooded. Extra work now competes for the same capacity.',
      'Database restored. Queued work can recover if capacity is available.',
    ]);
  });

  it('processes an incident before a later arrival at the same timestamp', () => {
    const simulation = createSimulation(
      config({
        seed: 'engine-test',
        arrivalRatePerSecond: 1,
        slowMultiplier: 1_000,
        incidents: [{ atMs: 855, serviceId: 'gateway', kind: 'slow' }],
        services: serviceConfig({
          gateway: { capacity: 1, latencyMs: 1, queueCapacity: 8 },
        }),
      }),
    );

    const snapshot = simulation.advanceTo(856);
    expect(snapshot.requests[0]).toMatchObject({
      serviceId: 'gateway',
      status: 'processing',
    });
    expect(snapshot.events).toContainEqual({
      id: 0,
      timeMs: 855,
      serviceId: 'gateway',
      kind: 'incident',
      message:
        'Gateway is slow. Work occupies capacity longer and queues can grow.',
    });
  });
});
