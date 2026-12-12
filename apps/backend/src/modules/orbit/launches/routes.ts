import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { Unauthorized } from "../../../platform/auth/contracts/errors.ts"
import { Authentication } from "../../../platform/auth/security.ts"
import { PlanetRequired } from "../planets/contracts/errors.ts"
import { OptionalAuthentication } from "../viewer.ts"
import { EchoTargetInvalid, LaunchNotFound, NotYourLaunch } from "./contracts/errors.ts"
import { FeedSort, FieldWindow, NewLaunch } from "./contracts/requests.ts"
import { Launch } from "./contracts/responses.ts"

/** Public reads. A session, if there is one, fills in `resonatedByMe`. Handlers: ./handlers. */
export class LaunchesGroup extends HttpApiGroup.make("orbitLaunches")
  .add(
    HttpApiEndpoint.get("feed", "/launches", {
      query: { window: Schema.optional(FieldWindow), sort: Schema.optional(FeedSort) },
      success: Schema.Array(Launch),
    }),
    HttpApiEndpoint.get("get", "/launches/:id", {
      params: { id: Schema.String },
      success: Launch,
      error: LaunchNotFound,
    }),
    HttpApiEndpoint.get("echoes", "/launches/:id/echoes", {
      params: { id: Schema.String },
      success: Schema.Array(Launch),
      error: LaunchNotFound,
    }),
  )
  .middleware(OptionalAuthentication) {}

/** Writes: need the access cookie and a planet. The author is the signed-in user. */
export class LaunchWritesGroup extends HttpApiGroup.make("orbitLaunchWrites")
  .add(
    HttpApiEndpoint.post("create", "/launches", {
      payload: NewLaunch,
      success: Launch.pipe(HttpApiSchema.status(201)),
      error: [PlanetRequired, Unauthorized],
    }),
    HttpApiEndpoint.post("echo", "/launches/:id/echoes", {
      params: { id: Schema.String },
      payload: NewLaunch,
      success: Launch.pipe(HttpApiSchema.status(201)),
      error: [LaunchNotFound, EchoTargetInvalid, PlanetRequired, Unauthorized],
    }),
    HttpApiEndpoint.post("resonate", "/launches/:id/resonance", {
      params: { id: Schema.String },
      success: Launch,
      error: [LaunchNotFound, PlanetRequired, Unauthorized],
    }),
    HttpApiEndpoint.delete("unresonate", "/launches/:id/resonance", {
      params: { id: Schema.String },
      success: Launch,
      error: [LaunchNotFound, PlanetRequired, Unauthorized],
    }),
    HttpApiEndpoint.delete("remove", "/launches/:id", {
      params: { id: Schema.String },
      success: HttpApiSchema.NoContent,
      error: [LaunchNotFound, NotYourLaunch, PlanetRequired, Unauthorized],
    }),
  )
  .middleware(Authentication) {}
