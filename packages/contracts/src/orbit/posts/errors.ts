import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"

export class PostNotFound extends HttpApiError.Problem<PostNotFound>()(
  "PostNotFound",
  { type: problemType("post-not-found"), status: 404, title: "Post not found" },
  { id: Schema.String },
) {}

/** Only the author can delete a post. */
export class NotYourPost extends HttpApiError.Problem<NotYourPost>()(
  "NotYourPost",
  { type: problemType("not-your-post"), status: 403, title: "Not your post" },
  { id: Schema.String },
) {}
