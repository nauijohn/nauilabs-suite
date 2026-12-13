import { Layer } from "effect"
import type { SqlClient } from "effect/sql/SqlClient"
import type { ConstellationSql } from "./modules/constellation/db.ts"
import type { OrbitSql } from "./modules/orbit/db.ts"
import type { ZenithSql } from "./modules/zenith/db.ts"
import type { AccessTokens } from "./platform/auth/services/jwt.ts"
import type { Password } from "./platform/auth/services/password.ts"
import { RefreshTokens } from "./platform/auth/services/refresh-tokens.ts"
import type { AppConfig } from "./platform/config.ts"
import { Users } from "./platform/users/services/users.ts"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { Api } from "./api.ts"
import { ItemsHandlersLive } from "./modules/app1/items/handlers/index.ts"
import { Items } from "./modules/app1/items/services/items.ts"
import { BoardsHandlersLive } from "./modules/constellation/boards/handlers/index.ts"
import { Boards } from "./modules/constellation/boards/services/boards.ts"
import { LiveRouteLive } from "./modules/constellation/live/route.ts"
import { BoardHub } from "./modules/constellation/live/services/hub.ts"
import { HealthHandlersLive } from "./modules/health/handlers/index.ts"
import { LaunchesHandlersLive, LaunchWritesHandlersLive } from "./modules/orbit/launches/handlers/index.ts"
import { Launches } from "./modules/orbit/launches/services/launches.ts"
import { PlanetsHandlersLive, PlanetWritesHandlersLive } from "./modules/orbit/planets/handlers/index.ts"
import { Planets } from "./modules/orbit/planets/services/planets.ts"
import { BookingsHandlersLive } from "./modules/zenith/bookings/handlers/index.ts"
import { Bookings } from "./modules/zenith/bookings/services/bookings.ts"
import { PaymentGateway } from "./modules/zenith/payments/services/gateway.ts"
import { StaysHandlersLive } from "./modules/zenith/stays/handlers/index.ts"
import { Stays } from "./modules/zenith/stays/services/stays.ts"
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
  LaunchesHandlersLive,
  LaunchWritesHandlersLive,
  PlanetsHandlersLive,
  PlanetWritesHandlersLive,
  StaysHandlersLive,
  BookingsHandlersLive,
  BoardsHandlersLive,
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
  // Constellation's WebSocket: a plain route, since it is not a request-and-response endpoint.
  LiveRouteLive,
)

/**
 * Every service a handler may yield, given the infrastructure-specific pieces.
 * Handlers yield services per request, so they must be provided here (to the
 * whole app), not with Layer.provide on a handlers layer.
 */
export const appServices = <E, R>(infra: Layer.Layer<SqlClient | OrbitSql | ZenithSql | ConstellationSql | AccessTokens | Password | AppConfig, E, R>) =>
  Layer.mergeAll(
    Users.layer,
    RefreshTokens.layer,
    Items.layerMemory,
    Launches.layer,
    Planets.layer,
    Stays.layer,
    // The only payment provider so far. A real one is chosen here, from config.
    Bookings.layer.pipe(Layer.provide(PaymentGateway.layerSandbox)),
    // The hub is shared: Boards publishes to it, and the live route reads from it.
    Boards.layer.pipe(Layer.provideMerge(BoardHub.layer)),
  ).pipe(Layer.provideMerge(infra))
