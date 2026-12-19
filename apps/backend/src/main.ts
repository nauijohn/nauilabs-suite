import { BunHttpServer, BunRuntime } from "@effect/platform-bun"
import { Config, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { ApiLive, appServices } from "./app.ts"
import { DbLive } from "./db.ts"
import { ConstellationDbLive } from "./modules/constellation/db.ts"
import { OrbitDbLive } from "./modules/orbit/db.ts"
import { ZenithDbLive } from "./modules/zenith/db.ts"
import { AccessTokens } from "./platform/auth/services/jwt.ts"
import { Password } from "./platform/auth/services/password.ts"
import { AppConfig } from "./platform/config.ts"

// Read PORT from the environment (validated as a real port), default 3000.
const ServerLive = BunHttpServer.layerConfig({
  port: Config.Port("PORT").pipe(Config.withDefault(3000)),
})

const ServicesLive = appServices(Layer.mergeAll(DbLive, OrbitDbLive, ZenithDbLive, ConstellationDbLive, AccessTokens.layer, Password.layer, AppConfig.layer))

const AppLive = HttpRouter.serve(ApiLive).pipe(Layer.provide(ServicesLive), Layer.provide(ServerLive))

// runMain wires SIGINT/SIGTERM to interruption, so the server shuts down gracefully.
BunRuntime.runMain(Layer.launch(AppLive))
