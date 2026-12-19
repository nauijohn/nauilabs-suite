import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"

/** No planet for that user or handle. On `GET /planets/me` it means "set up your planet". */
export class PlanetNotFound extends HttpApiError.Problem<PlanetNotFound>()(
  "PlanetNotFound",
  { type: problemType("planet-not-found"), status: 404, title: "Planet not found" },
  {},
) {}

/** A write (launching, resonating, following) needs a planet first. */
export class PlanetRequired extends HttpApiError.Problem<PlanetRequired>()(
  "PlanetRequired",
  { type: problemType("planet-required"), status: 403, title: "Set up your planet first" },
  {},
) {}

export class HandleTaken extends HttpApiError.Problem<HandleTaken>()(
  "HandleTaken",
  { type: problemType("handle-taken"), status: 409, title: "Handle taken" },
  { handle: Schema.String },
) {}

export class PlanetExists extends HttpApiError.Problem<PlanetExists>()(
  "PlanetExists",
  { type: problemType("planet-exists"), status: 409, title: "You already have a planet" },
  {},
) {}

/** Orbiting is something you do to another planet. */
export class CannotOrbitYourself extends HttpApiError.Problem<CannotOrbitYourself>()(
  "CannotOrbitYourself",
  { type: problemType("cannot-orbit-yourself"), status: 409, title: "You can't orbit yourself" },
  {},
) {}
