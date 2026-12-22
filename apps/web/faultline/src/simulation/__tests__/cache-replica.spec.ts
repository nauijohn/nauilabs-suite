import { BASE_CONFIG } from '../config';
import { createSimulation } from '../engine';

describe('cache and replicas', () => {
  it('serves repeated product reads while preserving payment writes', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, seed: 'cache' });
    simulation.dispatch({ type: 'set-cache', enabled: true });
    const snapshot = simulation.advanceTo(5_000);

    expect(snapshot.cacheEnabled).toBe(true);
    expect(snapshot.metrics.cacheHits).toBeGreaterThan(0);
    expect(snapshot.metrics.cacheMisses).toBeGreaterThan(0);
    expect(snapshot.metrics.databaseReads).toBe(snapshot.metrics.cacheMisses);
    expect(snapshot.metrics.databaseWrites).toBeGreaterThan(0);
  });

  it('clears the cache when disabled and never caches payment writes', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, seed: 'cache-off' });
    simulation.dispatch({ type: 'set-cache', enabled: true });
    simulation.advanceTo(2_000);
    simulation.dispatch({ type: 'set-cache', enabled: false });

    expect(simulation.getSnapshot().cacheEnabled).toBe(false);
    const before = simulation.getSnapshot().metrics.cacheHits;
    simulation.advanceTo(4_000);
    expect(simulation.getSnapshot().metrics.cacheHits).toBe(before);
    expect(simulation.getSnapshot().metrics.databaseWrites).toBeGreaterThan(0);
  });

  it('distributes work and survives a single-instance crash', () => {
    const simulation = createSimulation({
      ...BASE_CONFIG,
      seed: 'replica',
      arrivalRatePerSecond: 30,
    });
    simulation.dispatch({ type: 'add-replica', serviceId: 'payments' });
    simulation.advanceTo(5_000);
    const loaded = simulation.getSnapshot();
    expect(loaded.services.payments.instances).toHaveLength(2);
    expect(loaded.services.payments.instances[0].completed).toBeGreaterThan(0);
    expect(loaded.services.payments.instances[1].completed).toBeGreaterThan(0);

    simulation.dispatch({
      type: 'crash-instance',
      serviceId: 'payments',
      instanceId: 'payments-0',
    });
    expect(simulation.getSnapshot().services.payments.health).toBe('degraded');
    const beforeSuccess = simulation.getSnapshot().metrics.successfulCheckouts;
    const after = simulation.advanceTo(10_000);
    expect(after.services.payments.instances[1].crashed).toBe(false);
    expect(after.metrics.successfulCheckouts).toBeGreaterThan(beforeSuccess);
  });
});
