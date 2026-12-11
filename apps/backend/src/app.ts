import { Layer } from "effect"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { Api } from "./api.ts"
import { App1Live } from "./modules/app1/handlers.ts"
import { HealthLive } from "./modules/health/handlers.ts"
import { TangentLive } from "./modules/tangent/handlers.ts"

/**
 * The HTTP application: routes, handlers, docs. Shared by `main.ts` (real
 * server, production layers) and tests (web handler, test layers), so both run
 * the exact same pipeline. Infrastructure services are left as requirements
 * for the caller to provide.
 */

// One handlers layer per module. Every group in `Api` must be provided here,
// otherwise this fails to type-check (missing service requirement).
const HandlersLive = Layer.mergeAll(HealthLive, App1Live, TangentLive)

export const ApiLive = Layer.mergeAll(
  HttpApiBuilder.layer(Api, { openapiPath: "/api/openapi.json" }).pipe(Layer.provide(HandlersLive)),
  HttpApiScalar.layer(Api, { path: "/api/docs" }),
)
