import { Effect } from "effect"

const startedAt = Date.now()

/** GET /health */
export const check = () =>
  Effect.sync(() => ({
    status: "ok" as const,
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
  })).pipe(Effect.withSpan("health.check"))
