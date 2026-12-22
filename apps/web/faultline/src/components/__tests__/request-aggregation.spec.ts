import { aggregateRequests } from '../request-aggregation';
import type { RequestSnapshot } from '../../simulation/types';

const requests: RequestSnapshot[] = Array.from({ length: 200 }, (_, id) => ({
  id,
  idempotencyKey: `checkout-${id}`,
  kind: 'checkout',
  serviceId: 'payments',
  edgeId: 'orders-payments',
  status: id % 2 ? 'processing' : 'waiting',
  attempt: 1,
  progress: (id % 10) / 10,
  failureReason: null,
  totalLatencyMs: null,
  attemptedStages: ['gateway', 'orders', 'payments'],
}));

describe('aggregateRequests', () => {
  it('never exceeds its budget or loses request counts', () => {
    const glyphs = aggregateRequests(requests, 12);
    expect(glyphs.length).toBeLessThanOrEqual(12);
    expect(glyphs.reduce((total, glyph) => total + glyph.count, 0)).toBe(200);
  });

  it('uses stable edge, status, and progress-bucket groups', () => {
    expect(aggregateRequests(requests, 96)).toEqual(
      aggregateRequests(requests, 96),
    );
    expect(aggregateRequests(requests, 96)[0].count).toBeGreaterThan(1);
  });
});
