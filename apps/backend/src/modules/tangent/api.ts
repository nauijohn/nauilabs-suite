import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiError, HttpApiGroup, HttpApiSchema } from "effect/http-api"

/**
 * Tangent — the social app of the suite.
 *
 * Owns its own version prefix; the root `api.ts` adds /api, so routes resolve to
 * /api/tangent/v1/posts/...
 */

/** Post body: trimmed, 1–280 chars. Validated before the handler runs (400 on failure). */
export const PostContent = Schema.String.check(
  Schema.isTrimmed(),
  Schema.isMinLength(1),
  Schema.isMaxLength(280),
)

export const Post = Schema.Struct({
  id: Schema.String,
  authorId: Schema.String,
  content: Schema.String,
  likes: Schema.Number,
  /** ISO-8601 timestamp. */
  createdAt: Schema.String,
})
export type Post = typeof Post.Type

export const NewPost = Schema.Struct({
  // TODO(auth): take authorId from the session once auth exists, not the body.
  authorId: Schema.String,
  content: PostContent,
})
export type NewPost = typeof NewPost.Type

export class PostNotFound extends HttpApiError.Problem<PostNotFound>()(
  "PostNotFound",
  { type: "https://nauilabs.dev/problems/post-not-found", status: 404, title: "Post not found" },
  { id: Schema.String },
) {}

export class PostsGroup extends HttpApiGroup.make("tangentPosts").add(
  HttpApiEndpoint.get("feed", "/posts", { success: Schema.Array(Post) }),
  HttpApiEndpoint.get("get", "/posts/:id", {
    params: { id: Schema.String },
    success: Post,
    error: PostNotFound,
  }),
  HttpApiEndpoint.post("create", "/posts", {
    payload: NewPost,
    success: Post.pipe(HttpApiSchema.status(201)),
  }),
  HttpApiEndpoint.post("like", "/posts/:id/like", {
    params: { id: Schema.String },
    success: Post,
    error: PostNotFound,
  }),
) {}

export class TangentApi extends HttpApi.make("tangent").add(PostsGroup).prefix("/tangent/v1") {}
