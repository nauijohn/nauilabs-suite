import { Effect } from "effect"

const startedAt = Date.now()

/** GET /health */
export const check = Effect.fn("health.check")(function* () {
  return { status: "ok" as const, uptimeSeconds: Math.round((Date.now() - startedAt) / 1000) }
})
