import { Layer } from "effect"
import type { SqlClient } from "effect/sql/SqlClient"
import type { OrbitSql } from "./modules/orbit/db.ts"
import type { AccessTokens } from "./platform/auth/services/jwt.ts"
import type { Password } from "./platform/auth/services/password.ts"
import { RefreshTokens } from "./platform/auth/services/refresh-tokens.ts"
import type { AppConfig } from "./platform/config.ts"
import { Users } from "./platform/users/services/users.ts"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { Api } from "./api.ts"
import { ItemsHandlersLive } from "./modules/app1/items/handlers/index.ts"
import { Items } from "./modules/app1/items/services/items.ts"
import { HealthHandlersLive } from "./modules/health/handlers/index.ts"
import { PostsHandlersLive, PostWritesHandlersLive } from "./modules/orbit/posts/handlers/index.ts"
import { Posts } from "./modules/orbit/posts/services/posts.ts"
import { ProfilesHandlersLive, ProfileWritesHandlersLive } from "./modules/orbit/profiles/handlers/index.ts"
import { Profiles } from "./modules/orbit/profiles/services/profiles.ts"
import { AuthHandlersLive } from "./platform/auth/handlers/index.ts"
import { UsersHandlersLive } from "./platform/users/handlers/index.ts"
import { AuthenticationLive, BasicLoginLive } from "./platform/auth/middleware.ts"
import { ViewerLive } from "./modules/orbit/viewer.ts"

/**
 * The HTTP application: routes, handlers, docs. Shared by `main.ts` (real
 * server, production layers) and tests (web handler, test layers), so both run
 * the exact same pipeline. Infrastructure services (SqlClient, Users, tokens,
 * config, …) are left as requirements; see `PlatformServices` below.
 */

// One handlers layer per module. Every group in `Api` must be provided here,
// otherwise this fails to type-check (missing service requirement).
const HandlersLive = Layer.mergeAll(
  HealthHandlersLive,
  ItemsHandlersLive,
  PostsHandlersLive,
  PostWritesHandlersLive,
  ProfilesHandlersLive,
  ProfileWritesHandlersLive,
  AuthHandlersLive,
  UsersHandlersLive,
)

export const ApiLive = Layer.mergeAll(
  HttpApiBuilder.layer(Api, { openapiPath: "/api/openapi.json" }).pipe(
    Layer.provide(HandlersLive),
    // Middleware is resolved when routes are built, so it's merged, not just provided.
    Layer.provideMerge(Layer.mergeAll(AuthenticationLive, BasicLoginLive, ViewerLive)),
  ),
  HttpApiScalar.layer(Api, { path: "/api/docs" }),
)

/**
 * Every service a handler may yield, given the infrastructure-specific pieces.
 * Handlers yield services per request, so they must be provided here (to the
 * whole app), not with Layer.provide on a handlers layer.
 */
export const appServices = <E, R>(infra: Layer.Layer<SqlClient | OrbitSql | AccessTokens | Password | AppConfig, E, R>) =>
  Layer.mergeAll(Users.layer, RefreshTokens.layer, Items.layerMemory, Posts.layer, Profiles.layer).pipe(Layer.provideMerge(infra))
