import { Layer } from "effect"
import type { SqlClient } from "effect/sql/SqlClient"
import type { AccessTokens } from "./platform/auth/jwt.ts"
import type { Password } from "./platform/auth/password.ts"
import { RefreshTokens } from "./platform/auth/refresh-tokens.ts"
import type { AppConfig } from "./platform/config.ts"
import { Users } from "./platform/users/users.ts"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { Api } from "./api.ts"
import { App1Live } from "./modules/app1/handlers.ts"
import { HealthLive } from "./modules/health/handlers.ts"
import { TangentLive } from "./modules/tangent/handlers.ts"
import { PlatformLive } from "./platform/auth/handlers.ts"
import { AuthenticationLive } from "./platform/auth/middleware.ts"

/**
 * The HTTP application: routes, handlers, docs. Shared by `main.ts` (real
 * server, production layers) and tests (web handler, test layers), so both run
 * the exact same pipeline. Infrastructure services (SqlClient, Users, tokens,
 * config, …) are left as requirements; see `PlatformServices` below.
 */

// One handlers layer per module. Every group in `Api` must be provided here,
// otherwise this fails to type-check (missing service requirement).
const HandlersLive = Layer.mergeAll(HealthLive, App1Live, TangentLive, PlatformLive)

export const ApiLive = Layer.mergeAll(
  HttpApiBuilder.layer(Api, { openapiPath: "/api/openapi.json" }).pipe(
    Layer.provide(HandlersLive),
    // Middleware is resolved when routes are built, so it's merged, not just provided.
    Layer.provideMerge(AuthenticationLive),
  ),
  HttpApiScalar.layer(Api, { path: "/api/docs" }),
)

/** Platform services every deployment needs, given the infrastructure-specific pieces. */
export const platformServices = <E, R>(infra: Layer.Layer<SqlClient | AccessTokens | Password | AppConfig, E, R>) =>
  Layer.mergeAll(Users.layer, RefreshTokens.layer).pipe(Layer.provideMerge(infra))
