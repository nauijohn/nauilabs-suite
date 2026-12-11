import { Clock, Effect } from "effect"

/** Current time as an ISO-8601 UTC string, from Effect's Clock (TestClock-controllable). */
export const nowIso: Effect.Effect<string> = Effect.map(Clock.currentTimeMillis, (ms) => new Date(ms).toISOString())

/** ISO-8601 UTC string `ms` milliseconds from now. */
export const isoIn = (ms: number): Effect.Effect<string> =>
  Effect.map(Clock.currentTimeMillis, (now) => new Date(now + ms).toISOString())
