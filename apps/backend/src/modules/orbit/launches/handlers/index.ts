import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { create } from "./create.ts"
import { echo } from "./echo.ts"
import { echoes } from "./echoes.ts"
import { feed } from "./feed.ts"
import { get } from "./get.ts"
import { resonate } from "./resonate.ts"
import { remove } from "./remove.ts"
import { unresonate } from "./unresonate.ts"

/** Handler tables for the routes in ../routes.ts. Launches is provided app-wide (app.ts appServices). */
export const LaunchesHandlersLive = HttpApiBuilder.group(Api, "orbitLaunches", (handlers) =>
  handlers.handle("feed", feed).handle("get", get).handle("echoes", echoes),
)

export const LaunchWritesHandlersLive = HttpApiBuilder.group(Api, "orbitLaunchWrites", (handlers) =>
  handlers.handle("create", create).handle("echo", echo).handle("resonate", resonate).handle("unresonate", unresonate).handle("remove", remove),
)
