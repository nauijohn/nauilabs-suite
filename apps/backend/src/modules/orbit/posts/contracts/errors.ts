import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"

export class PostNotFound extends HttpApiError.Problem<PostNotFound>()(
  "PostNotFound",
  { type: "https://nauilabs.dev/problems/post-not-found", status: 404, title: "Post not found" },
  { id: Schema.String },
) {}
