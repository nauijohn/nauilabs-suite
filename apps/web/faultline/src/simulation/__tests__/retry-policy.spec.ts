import { nextRetryDelayMs } from '../retry-policy';

describe('nextRetryDelayMs', () => {
  it('allows exactly two additional attempts with exponential backoff and jitter', () => {
    expect(nextRetryDelayMs(1, 100, () => 0)).toBe(100);
    expect(nextRetryDelayMs(2, 100, () => 0.5)).toBe(250);
    expect(nextRetryDelayMs(3, 100, () => 0.5)).toBeNull();
  });
});
