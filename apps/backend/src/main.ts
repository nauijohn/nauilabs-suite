import { BunHttpServer, BunRuntime } from "@effect/platform-bun"
import { Config, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { HttpApiBuilder, HttpApiScalar } from "effect/http-api"
import { Api } from "./api.ts"
import { App1Live } from "./modules/app1/handlers.ts"
import { HealthLive } from "./modules/health/handlers.ts"
import { TangentLive } from "./modules/tangent/handlers.ts"

// One handlers layer per module. Every group in `Api` must be provided here,
// otherwise this fails to type-check (missing service requirement).
const HandlersLive = Layer.mergeAll(HealthLive, App1Live, TangentLive)

// Register the API on the router (+ OpenAPI JSON) and mount Scalar docs at /api/docs.
const ApiLive = HttpApiBuilder.layer(Api, { openapiPath: "/api/openapi.json" }).pipe(
  Layer.provide(HandlersLive),
)
const DocsLive = HttpApiScalar.layer(Api, { path: "/api/docs" })

// Read PORT from the environment (validated as a real port), default 3000.
const ServerLive = BunHttpServer.layerConfig({
  port: Config.Port("PORT").pipe(Config.withDefault(3000)),
})

const AppLive = HttpRouter.serve(Layer.mergeAll(ApiLive, DocsLive)).pipe(
  Layer.provide(ServerLive),
)

// runMain wires SIGINT/SIGTERM to interruption, so the server shuts down gracefully.
BunRuntime.runMain(Layer.launch(AppLive))
