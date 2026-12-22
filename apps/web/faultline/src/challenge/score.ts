import { BLACK_FRIDAY_CONFIG } from '../simulation/config';
import type { SimulationMetrics } from '../simulation/types';

export interface ChallengeScore {
  score: number;
  completionRate: number;
  latency: number;
  p95SuccessfulLatencyMs: number | null;
  averageMitigationCost: number;
  efficiency: number;
  successfulCheckouts: number;
  admittedCheckouts: number;
  seed: string;
  version: number;
}

export function nearestRankPercentile(
  values: readonly number[],
  percentile: number,
): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const rank = Math.min(
    sorted.length,
    Math.max(1, Math.ceil(percentile * sorted.length)),
  );
  return sorted[rank - 1];
}

export function calculateChallengeScore(
  metrics: Pick<
    SimulationMetrics,
    | 'admittedCheckouts'
    | 'successfulCheckouts'
    | 'successfulLatenciesMs'
    | 'mitigationCostMs'
  >,
  durationMs: number,
  seed = BLACK_FRIDAY_CONFIG.seed,
  version = BLACK_FRIDAY_CONFIG.version,
): ChallengeScore {
  const { admittedCheckouts, successfulCheckouts } = metrics;
  const completionRate = admittedCheckouts
    ? successfulCheckouts / admittedCheckouts
    : 0;
  const p95SuccessfulLatencyMs = nearestRankPercentile(
    metrics.successfulLatenciesMs,
    0.95,
  );
  const latency =
    p95SuccessfulLatencyMs === null
      ? 0
      : Math.min(1, Math.max(0, (2_000 - p95SuccessfulLatencyMs) / 1_200));
  const averageMitigationCost =
    durationMs > 0 ? metrics.mitigationCostMs / durationMs : 0;
  const efficiency = 1 - Math.min(averageMitigationCost / 60, 1);
  return {
    score: Math.round(70 * completionRate + 20 * latency + 10 * efficiency),
    completionRate,
    latency,
    p95SuccessfulLatencyMs,
    averageMitigationCost,
    efficiency,
    successfulCheckouts,
    admittedCheckouts,
    seed,
    version,
  };
}
