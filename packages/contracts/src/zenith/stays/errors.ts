import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"

export class StayNotFound extends HttpApiError.Problem<StayNotFound>()(
  "StayNotFound",
  { type: problemType("stay-not-found"), status: 404, title: "Stay not found" },
  { slug: Schema.String },
) {}
