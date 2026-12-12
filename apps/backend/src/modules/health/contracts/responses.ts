import { Schema } from "effect"

export const HealthStatus = Schema.Struct({
  status: Schema.Literal("ok"),
  uptimeSeconds: Schema.Number,
})
