import { HttpApi } from "effect/http-api"
import { LaunchesGroup, LaunchWritesGroup } from "./launches/routes.ts"
import { PlanetsGroup, PlanetWritesGroup } from "./planets/routes.ts"

/**
 * Orbit — the social app of the suite.
 *
 * Owns its own version prefix; the root `api.ts` adds /api, so routes resolve
 * to /api/orbit/v1/launches/...
 */
export class OrbitApi extends HttpApi.make("orbit").add(LaunchesGroup).add(LaunchWritesGroup).add(PlanetsGroup).add(PlanetWritesGroup).prefix("/orbit/v1") {}
