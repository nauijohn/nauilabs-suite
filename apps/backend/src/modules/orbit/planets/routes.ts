import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { Unauthorized } from "../../../platform/auth/contracts/errors.ts"
import { Authentication } from "../../../platform/auth/security.ts"
import { Launch } from "../launches/contracts/responses.ts"
import { OptionalAuthentication } from "../viewer.ts"
import { CannotOrbitYourself, HandleTaken, PlanetExists, PlanetNotFound, PlanetRequired } from "./contracts/errors.ts"
import { NewPlanet, PlanetQuery } from "./contracts/requests.ts"
import { Planet } from "./contracts/responses.ts"

/**
 * Public: anyone can look planets up. A session, if there is one, fills in
 * `orbitedByMe` / `orbitsMe`. `/handle/` keeps handles from colliding with `/me`.
 */
export class PlanetsGroup extends HttpApiGroup.make("orbitPlanets")
  .add(
    HttpApiEndpoint.get("search", "/planets", {
      query: { q: Schema.optional(PlanetQuery) },
      success: Schema.Array(Planet),
    }),
    HttpApiEndpoint.get("byHandle", "/planets/handle/:handle", {
      params: { handle: Schema.String },
      success: Planet,
      error: PlanetNotFound,
    }),
    HttpApiEndpoint.get("launches", "/planets/handle/:handle/launches", {
      params: { handle: Schema.String },
      success: Schema.Array(Launch),
      error: PlanetNotFound,
    }),
    HttpApiEndpoint.get("satellites", "/planets/handle/:handle/satellites", {
      params: { handle: Schema.String },
      success: Schema.Array(Planet),
      error: PlanetNotFound,
    }),
  )
  .middleware(OptionalAuthentication) {}

/** Your own planet, and orbiting others: needs the access cookie. */
export class PlanetWritesGroup extends HttpApiGroup.make("orbitPlanetWrites")
  .add(
    HttpApiEndpoint.get("me", "/planets/me", { success: Planet, error: [PlanetNotFound, Unauthorized] }),
    HttpApiEndpoint.post("create", "/planets/me", {
      payload: NewPlanet,
      success: Planet.pipe(HttpApiSchema.status(201)),
      error: [HandleTaken, PlanetExists, Unauthorized],
    }),
    HttpApiEndpoint.post("orbit", "/planets/handle/:handle/orbit", {
      params: { handle: Schema.String },
      success: Planet,
      error: [PlanetNotFound, CannotOrbitYourself, PlanetRequired, Unauthorized],
    }),
    HttpApiEndpoint.delete("leaveOrbit", "/planets/handle/:handle/orbit", {
      params: { handle: Schema.String },
      success: Planet,
      error: [PlanetNotFound, PlanetRequired, Unauthorized],
    }),
  )
  .middleware(Authentication) {}
