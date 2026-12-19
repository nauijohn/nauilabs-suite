import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { byHandle } from "./by-handle.ts"
import { create } from "./create.ts"
import { launches } from "./launches.ts"
import { me } from "./me.ts"
import { leaveOrbit, orbit } from "./orbit.ts"
import { satellites } from "./satellites.ts"
import { search } from "./search.ts"

/** Handler tables for ../routes.ts. Planets is provided app-wide (app.ts appServices). */
export const PlanetsHandlersLive = HttpApiBuilder.group(Api, "orbitPlanets", (handlers) =>
  handlers.handle("search", search).handle("byHandle", byHandle).handle("launches", launches).handle("satellites", satellites),
)

export const PlanetWritesHandlersLive = HttpApiBuilder.group(Api, "orbitPlanetWrites", (handlers) =>
  handlers.handle("me", me).handle("create", create).handle("orbit", orbit).handle("leaveOrbit", leaveOrbit),
)
