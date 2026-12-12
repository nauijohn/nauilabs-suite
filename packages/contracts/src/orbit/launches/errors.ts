import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"

export class LaunchNotFound extends HttpApiError.Problem<LaunchNotFound>()(
  "LaunchNotFound",
  { type: problemType("launch-not-found"), status: 404, title: "Launch not found" },
  { id: Schema.String },
) {}

/** Only the author can delete a launch. */
export class NotYourLaunch extends HttpApiError.Problem<NotYourLaunch>()(
  "NotYourLaunch",
  { type: problemType("not-your-launch"), status: 403, title: "Not your launch" },
  { id: Schema.String },
) {}

/** Echoes go on launches. Echoing an echo (a ripple) isn't open yet. */
export class EchoTargetInvalid extends HttpApiError.Problem<EchoTargetInvalid>()(
  "EchoTargetInvalid",
  { type: problemType("echo-target-invalid"), status: 409, title: "You can only echo a launch" },
  { id: Schema.String },
) {}
