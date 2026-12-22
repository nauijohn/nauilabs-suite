import { BASE_CONFIG } from '../../simulation/config';
import { createSimulation } from '../../simulation/engine';
import { calculateChallengeScore, nearestRankPercentile } from '../score';

const zeroMetrics = {
  admittedCheckouts: 0,
  successfulCheckouts: 0,
  failedCheckouts: 0,
  successfulLatenciesMs: [],
  mitigationCostMs: 0,
  lastCostTimeMs: 90_000,
};

describe('challenge scoring', () => {
  it('uses nearest-rank p95 and handles zero admitted or successful checkouts', () => {
    expect(nearestRankPercentile([100, 200, 300, 400], 0.95)).toBe(400);
    expect(nearestRankPercentile([], 0.95)).toBeNull();
    expect(calculateChallengeScore(zeroMetrics, 90_000).score).toBe(10);
    expect(
      calculateChallengeScore({ ...zeroMetrics, admittedCheckouts: 10 }, 90_000)
        .completionRate,
    ).toBe(0);
  });

  it('weights completion, clamps latency, and bounds the total', () => {
    const score = calculateChallengeScore(
      {
        ...zeroMetrics,
        admittedCheckouts: 10,
        successfulCheckouts: 10,
        successfulLatenciesMs: Array(10).fill(800),
      },
      90_000,
    );
    expect(score).toMatchObject({
      score: 100,
      completionRate: 1,
      p95SuccessfulLatencyMs: 800,
    });
    expect(
      calculateChallengeScore(
        { ...zeroMetrics, mitigationCostMs: 9_000_000 },
        90_000,
      ).score,
    ).toBe(0);
  });

  it('integrates mitigation changes over simulated active time', () => {
    const simulation = createSimulation({ ...BASE_CONFIG, durationMs: 10_000 });
    simulation.advanceTo(2_000);
    simulation.dispatch({ type: 'set-cache', enabled: true });
    simulation.advanceTo(6_000);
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
    const ended = simulation.advanceTo(10_000);

    expect(ended.metrics.mitigationCostMs).toBe(120_000);
    expect(ended.activeMitigationCost).toBe(18);
  });
});
