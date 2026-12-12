import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"

export class PostNotFound extends HttpApiError.Problem<PostNotFound>()(
  "PostNotFound",
  { type: problemType("post-not-found"), status: 404, title: "Post not found" },
  { id: Schema.String },
) {}
