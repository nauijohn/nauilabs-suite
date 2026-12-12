import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { byHandle } from "./by-handle.ts"
import { create } from "./create.ts"
import { me } from "./me.ts"

/** Handler tables for ../routes.ts. Planets is provided app-wide (app.ts appServices). */
export const PlanetsHandlersLive = HttpApiBuilder.group(Api, "orbitPlanets", (handlers) =>
  handlers.handle("byHandle", byHandle),
)

export const PlanetWritesHandlersLive = HttpApiBuilder.group(Api, "orbitPlanetWrites", (handlers) =>
  handlers.handle("me", me).handle("create", create),
)
