import {
  createChallengeUrl,
  createShareSummary,
  parseChallengeQuery,
} from '../share';
const score = {
  score: 82,
  completionRate: 0.91,
  latency: 0.89,
  p95SuccessfulLatencyMs: 930,
  averageMitigationCost: 12,
  efficiency: 0.8,
  successfulCheckouts: 91,
  admittedCheckouts: 100,
  seed: 'black-friday-v1',
  version: 1,
};

describe('challenge sharing', () => {
  it('canonicalizes invalid query parameters', () => {
    expect(parseChallengeQuery('?challenge=other&seed=wrong&v=99')).toEqual({
      challenge: 'black-friday',
      seed: 'black-friday-v1',
      version: 1,
      valid: false,
    });
    expect(
      parseChallengeQuery('?challenge=black-friday&seed=black-friday-v1&v=1')
        .valid,
    ).toBe(true);
  });

  it('shares a canonical URL and summary without embedding a claimed score', () => {
    const url = createChallengeUrl('https://nauilabs.example/faultline');
    const summary = createShareSummary(score, url);
    expect(url).toBe(
      'https://nauilabs.example/faultline?challenge=black-friday&seed=black-friday-v1&v=1',
    );
    expect(summary).toContain('82/100');
    expect(summary).toContain('91% completion');
    expect(summary).toContain('p95 latency: 930ms');
    expect(summary).toContain(url);
    expect(new URL(url).searchParams.has('score')).toBe(false);
  });
});

it('keeps a near-perfect completion rate distinct from 100 percent', () => {
  const summary = createShareSummary(
    {
      ...score,
      admittedCheckouts: 2_627,
      successfulCheckouts: 2_618,
      completionRate: 2_618 / 2_627,
    },
    'https://nauilabs.example/faultline',
  );
  expect(summary).toContain('99.66% completion');
});
