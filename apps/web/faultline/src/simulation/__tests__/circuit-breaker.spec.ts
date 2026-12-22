import { CircuitBreaker } from '../circuit-breaker';

function observe(breaker: CircuitBreaker, succeeded: boolean, timeMs: number) {
  const permit = breaker.beginCall(timeMs);
  expect(permit).not.toBeNull();
  breaker.finishCall(permit!, succeeded, timeMs);
}

describe('CircuitBreaker', () => {
  it('opens at a 50% failure rate after five calls and rejects during cooldown', () => {
    const breaker = new CircuitBreaker(2_000);
    [true, false, true, false, false].forEach((success, index) => {
      observe(breaker, success, index);
    });

    expect(breaker.state).toBe('open');
    expect(breaker.beginCall(1_999)).toBeNull();
  });

  it('admits one half-open probe and closes only after success', () => {
    const breaker = new CircuitBreaker(2_000);
    [false, false, true, false, false].forEach((success, index) => {
      observe(breaker, success, index);
    });

    const probe = breaker.beginCall(2_004);
    expect(probe).toEqual({ probe: true });
    expect(breaker.state).toBe('half-open');
    expect(breaker.beginCall(2_004)).toBeNull();
    breaker.finishCall(probe!, true, 2_014);
    expect(breaker.state).toBe('closed');
  });

  it('reopens after a failed half-open probe', () => {
    const breaker = new CircuitBreaker(100);
    [false, false, true, false, false].forEach((success, index) => {
      observe(breaker, success, index);
    });
    const probe = breaker.beginCall(104);
    breaker.finishCall(probe!, false, 104);
    expect(breaker.state).toBe('open');
  });

  it('ignores closed-call outcomes from before a successful recovery', () => {
    const breaker = new CircuitBreaker(100);
    const stalePermit = breaker.beginCall(0);
    expect(stalePermit).toEqual({ probe: false });
    [false, false, true, false, false].forEach((success, index) => {
      observe(breaker, success, index);
    });
    const probe = breaker.beginCall(104);
    breaker.finishCall(probe!, true, 104);
    expect(breaker.observedCallCount).toBe(0);

    breaker.finishCall(stalePermit!, false, 105);

    expect(breaker.state).toBe('closed');
    expect(breaker.observedCallCount).toBe(0);
  });

  it('retains only the latest ten closed-call observations', () => {
    const breaker = new CircuitBreaker(100);
    for (let index = 0; index < 12; index += 1) observe(breaker, true, index);
    expect(breaker.observedCallCount).toBe(10);
    expect(breaker.state).toBe('closed');
  });
});
