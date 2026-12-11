import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api"

export const HealthStatus = Schema.Struct({
  status: Schema.Literal("ok"),
  uptimeSeconds: Schema.Number,
})

export class HealthGroup extends HttpApiGroup.make("health").add(
  HttpApiEndpoint.get("check", "/health", { success: HealthStatus }),
) {}

/** Infra endpoint: mounted at the root (/health), outside /api/v1. */
export class HealthApi extends HttpApi.make("health").add(HealthGroup) {}
