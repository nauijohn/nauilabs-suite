import { HttpApi } from "effect/http-api"
import { App1Api } from "./modules/app1/api.ts"
import { ConstellationApi } from "./modules/constellation/api.ts"
import { HealthApi } from "./modules/health/api.ts"
import { OrbitApi } from "./modules/orbit/api.ts"
import { ZenithApi } from "./modules/zenith/api.ts"
import { PlatformApi } from "./platform/api.ts"

/**
 * Composition root for the API contract.
 *
 * Each module owns its own `/<name>/v<n>` prefix, so apps version independently:
 *   /api/platform/v1/...  suite-wide identity (auth, users)
 *   /api/<app>/v1/...     one entry per portfolio app
 *   /health               infra, unversioned
 *
 * `.prefix()` only applies to groups added *before* it, so apps go above the
 * `/api` prefix and infra endpoints below it.
 *
 * To add an app: copy modules/app1 (one folder per resource: contracts/,
 * routes.ts, handlers/, services/), give its api.ts `.prefix("/<app>/v1")`,
 * add it here with `.addHttpApi(...)`, and add its handlers layer in app.ts.
 */
export class Api extends HttpApi.make("portfolio")
  .addHttpApi(PlatformApi)
  .addHttpApi(App1Api)
  .addHttpApi(OrbitApi)
  .addHttpApi(ZenithApi)
  .addHttpApi(ConstellationApi)
  .prefix("/api")
  .addHttpApi(HealthApi) {}
