import { BunHttpServer, BunRuntime } from "@effect/platform-bun"
import { Config, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { ApiLive } from "./app.ts"

// Read PORT from the environment (validated as a real port), default 3000.
const ServerLive = BunHttpServer.layerConfig({
  port: Config.Port("PORT").pipe(Config.withDefault(3000)),
})

const AppLive = HttpRouter.serve(ApiLive).pipe(Layer.provide(ServerLive))

// runMain wires SIGINT/SIGTERM to interruption, so the server shuts down gracefully.
BunRuntime.runMain(Layer.launch(AppLive))
