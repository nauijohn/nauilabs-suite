import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { Unauthorized } from "../../../platform/auth/contracts/errors.ts"
import { Authentication } from "../../../platform/auth/security.ts"
import { PostNotFound } from "./contracts/errors.ts"
import { NewPost } from "./contracts/requests.ts"
import { Post } from "./contracts/responses.ts"

/** Public routes for /posts: anyone can read. Handlers: ./handlers. */
export class PostsGroup extends HttpApiGroup.make("orbitPosts").add(
  HttpApiEndpoint.get("feed", "/posts", { success: Schema.Array(Post) }),
  HttpApiEndpoint.get("get", "/posts/:id", {
    params: { id: Schema.String },
    success: Post,
    error: PostNotFound,
  }),
) {}

/** Writes to /posts: need the access cookie. The author is the signed-in user. */
export class PostWritesGroup extends HttpApiGroup.make("orbitPostWrites")
  .add(
    HttpApiEndpoint.post("create", "/posts", {
      payload: NewPost,
      success: Post.pipe(HttpApiSchema.status(201)),
      error: Unauthorized,
    }),
    HttpApiEndpoint.post("like", "/posts/:id/like", {
      params: { id: Schema.String },
      success: Post,
      error: [PostNotFound, Unauthorized],
    }),
  )
  .middleware(Authentication) {}
