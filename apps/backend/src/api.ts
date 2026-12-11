import { HttpApi } from "effect/http-api"
import { App1Api } from "./modules/app1/api.ts"
import { HealthApi } from "./modules/health/api.ts"
import { TangentApi } from "./modules/tangent/api.ts"

/**
 * Composition root for the API contract.
 *
 * `.prefix()` only applies to groups added *before* it, so:
 *   - portfolio apps go above it  -> /api/v1/<app>/...
 *   - infra endpoints go below it -> /health
 *
 * To add an app: copy modules/app1, then `.addHttpApi(App2Api)` here and
 * provide its handlers layer in main.ts.
 */
export class Api extends HttpApi.make("portfolio")
  .addHttpApi(App1Api)
  .addHttpApi(TangentApi)
  .prefix("/api/v1")
  .addHttpApi(HealthApi) {}
