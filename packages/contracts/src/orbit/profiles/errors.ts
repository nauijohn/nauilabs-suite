import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"

/** No planet for that user or handle. On `GET /profiles/me` it means "set up your planet". */
export class ProfileNotFound extends HttpApiError.Problem<ProfileNotFound>()(
  "ProfileNotFound",
  { type: problemType("profile-not-found"), status: 404, title: "Profile not found" },
  {},
) {}

/** A write (launching, resonating, following) needs a planet first. */
export class ProfileRequired extends HttpApiError.Problem<ProfileRequired>()(
  "ProfileRequired",
  { type: problemType("profile-required"), status: 403, title: "Set up your planet first" },
  {},
) {}

export class HandleTaken extends HttpApiError.Problem<HandleTaken>()(
  "HandleTaken",
  { type: problemType("handle-taken"), status: 409, title: "Handle taken" },
  { handle: Schema.String },
) {}

export class ProfileExists extends HttpApiError.Problem<ProfileExists>()(
  "ProfileExists",
  { type: problemType("profile-exists"), status: 409, title: "You already have a planet" },
  {},
) {}
