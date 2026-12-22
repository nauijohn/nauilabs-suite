import { BLACK_FRIDAY_CONFIG } from '../simulation/config';
import type { ChallengeScore } from './score';

const challengeParameters = {
  challenge: 'black-friday',
  seed: BLACK_FRIDAY_CONFIG.seed,
  v: String(BLACK_FRIDAY_CONFIG.version),
};

export function parseChallengeQuery(search: string) {
  const parameters = new URLSearchParams(search);
  const entries = Object.entries(challengeParameters);
  const valid =
    parameters.size === entries.length &&
    entries.every(([key, value]) => parameters.get(key) === value);
  return {
    challenge: challengeParameters.challenge,
    seed: BLACK_FRIDAY_CONFIG.seed,
    version: BLACK_FRIDAY_CONFIG.version,
    valid,
  };
}

export function createChallengeUrl(originAndPath: string): string {
  const url = new URL(originAndPath);
  url.search = new URLSearchParams(challengeParameters).toString();
  url.hash = '';
  return url.toString();
}

export function createShareSummary(
  score: ChallengeScore,
  challengeUrl: string,
): string {
  const p95 =
    score.p95SuccessfulLatencyMs === null
      ? 'n/a'
      : `${score.p95SuccessfulLatencyMs}ms`;
  return [
    `Faultline — Survive Black Friday: ${score.score}/100`,
    `${Number((score.completionRate * 100).toFixed(2))}% completion (${score.successfulCheckouts}/${score.admittedCheckouts})`,
    `p95 latency: ${p95}`,
    `Seed: ${score.seed} · Scenario version: ${score.version}`,
    challengeUrl,
  ].join('\n');
}
