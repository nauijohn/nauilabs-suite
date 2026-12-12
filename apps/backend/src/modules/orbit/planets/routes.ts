import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { Unauthorized } from "../../../platform/auth/contracts/errors.ts"
import { Authentication } from "../../../platform/auth/security.ts"
import { HandleTaken, PlanetExists, PlanetNotFound } from "./contracts/errors.ts"
import { NewPlanet } from "./contracts/requests.ts"
import { Planet } from "./contracts/responses.ts"

/** Public: anyone can look a planet up by handle. `/handle/` keeps handles from colliding with `/me`. */
export class PlanetsGroup extends HttpApiGroup.make("orbitPlanets").add(
  HttpApiEndpoint.get("byHandle", "/planets/handle/:handle", {
    params: { handle: Schema.String },
    success: Planet,
    error: PlanetNotFound,
  }),
) {}

/** Your own planet: needs the access cookie. */
export class PlanetWritesGroup extends HttpApiGroup.make("orbitPlanetWrites")
  .add(
    HttpApiEndpoint.get("me", "/planets/me", { success: Planet, error: [PlanetNotFound, Unauthorized] }),
    HttpApiEndpoint.post("create", "/planets/me", {
      payload: NewPlanet,
      success: Planet.pipe(HttpApiSchema.status(201)),
      error: [HandleTaken, PlanetExists, Unauthorized],
    }),
  )
  .middleware(Authentication) {}
