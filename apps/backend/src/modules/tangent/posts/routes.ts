import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { PostNotFound } from "./contracts/errors.ts"
import { NewPost } from "./contracts/requests.ts"
import { Post } from "./contracts/responses.ts"

/** Routes for /posts. Handlers: ./handlers. */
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
