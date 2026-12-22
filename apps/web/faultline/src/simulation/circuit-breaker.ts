export type BreakerState = 'closed' | 'open' | 'half-open';
export interface BreakerPermit {
  probe: boolean;
}

export class CircuitBreaker {
  private outcomes: boolean[] = [];
  private openedAtMs = Number.NEGATIVE_INFINITY;
  private probeInFlight = false;
  private currentState: BreakerState = 'closed';
  private epoch = 0;
  private readonly permitEpochs = new WeakMap<BreakerPermit, number>();

  constructor(private readonly cooldownMs: number) {}

  get state(): BreakerState {
    return this.currentState;
  }

  get observedCallCount(): number {
    return this.outcomes.length;
  }

  beginCall(timeMs: number): BreakerPermit | null {
    this.advance(timeMs);
    if (this.currentState === 'open') return null;
    if (this.currentState === 'half-open') {
      if (this.probeInFlight) return null;
      this.probeInFlight = true;
      const permit = { probe: true };
      this.permitEpochs.set(permit, this.epoch);
      return permit;
    }
    const permit = { probe: false };
    this.permitEpochs.set(permit, this.epoch);
    return permit;
  }

  finishCall(permit: BreakerPermit, succeeded: boolean, timeMs: number): void {
    if (this.permitEpochs.get(permit) !== this.epoch) return;
    if (permit.probe) {
      if (this.currentState !== 'half-open') return;
      this.probeInFlight = false;
      if (succeeded) this.reset();
      else this.open(timeMs);
      return;
    }
    if (this.currentState !== 'closed') return;
    this.outcomes.push(succeeded);
    if (this.outcomes.length > 10) this.outcomes.shift();
    const failures = this.outcomes.filter((outcome) => !outcome).length;
    if (this.outcomes.length >= 5 && failures / this.outcomes.length >= 0.5) {
      this.open(timeMs);
    }
  }

  advance(timeMs: number): void {
    if (
      this.currentState === 'open' &&
      timeMs - this.openedAtMs >= this.cooldownMs
    ) {
      this.currentState = 'half-open';
      this.probeInFlight = false;
    }
  }

  reset(): void {
    this.epoch += 1;
    this.outcomes = [];
    this.probeInFlight = false;
    this.currentState = 'closed';
  }

  private open(timeMs: number): void {
    this.openedAtMs = timeMs;
    this.probeInFlight = false;
    this.currentState = 'open';
  }
}
