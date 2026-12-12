import { Clock, Duration, Effect, Layer } from "effect"

/**
 * A wall clock the test can move forward from outside the app (the web
 * handler runs its own fibers, so TestClock.adjust can't reach it).
 */
export const makeTestTime = (start = Date.UTC(2026, 0, 1)) => {
  let offset = 0
  const now = () => start + offset
  const clock: Clock.Clock = {
    currentTimeMillisUnsafe: now,
    currentTimeMillis: Effect.sync(now),
    currentTimeNanosUnsafe: () => BigInt(now()) * 1_000_000n,
    currentTimeNanos: Effect.sync(() => BigInt(now()) * 1_000_000n),
    monotonicTimeNanosUnsafe: () => BigInt(now()) * 1_000_000n,
    monotonicTimeNanos: Effect.sync(() => BigInt(now()) * 1_000_000n),
    sleep: (d) => Effect.sync(() => void (offset += Duration.toMillis(d))),
  }
  return {
    layer: Layer.succeed(Clock.Clock, clock),
    advance: (d: Duration.Input) => void (offset += Duration.toMillis(Duration.fromInputUnsafe(d))),
    now,
  }
}
