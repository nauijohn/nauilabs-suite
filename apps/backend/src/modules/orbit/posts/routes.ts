import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { Unauthorized } from "../../../platform/auth/contracts/errors.ts"
import { Authentication } from "../../../platform/auth/security.ts"
import { ProfileRequired } from "../profiles/contracts/errors.ts"
import { OptionalAuthentication } from "../viewer.ts"
import { NotYourPost, PostNotFound } from "./contracts/errors.ts"
import { FieldWindow, NewPost } from "./contracts/requests.ts"
import { Post } from "./contracts/responses.ts"

/** Public reads. A session, if there is one, fills in `likedByMe`. Handlers: ./handlers. */
export class PostsGroup extends HttpApiGroup.make("orbitPosts")
  .add(
    HttpApiEndpoint.get("feed", "/posts", {
      query: { window: Schema.optional(FieldWindow) },
      success: Schema.Array(Post),
    }),
    HttpApiEndpoint.get("get", "/posts/:id", {
      params: { id: Schema.String },
      success: Post,
      error: PostNotFound,
    }),
  )
  .middleware(OptionalAuthentication) {}

/** Writes: need the access cookie and a planet. The author is the signed-in user. */
export class PostWritesGroup extends HttpApiGroup.make("orbitPostWrites")
  .add(
    HttpApiEndpoint.post("create", "/posts", {
      payload: NewPost,
      success: Post.pipe(HttpApiSchema.status(201)),
      error: [ProfileRequired, Unauthorized],
    }),
    HttpApiEndpoint.post("like", "/posts/:id/like", {
      params: { id: Schema.String },
      success: Post,
      error: [PostNotFound, ProfileRequired, Unauthorized],
    }),
    HttpApiEndpoint.delete("unlike", "/posts/:id/like", {
      params: { id: Schema.String },
      success: Post,
      error: [PostNotFound, ProfileRequired, Unauthorized],
    }),
    HttpApiEndpoint.delete("remove", "/posts/:id", {
      params: { id: Schema.String },
      success: HttpApiSchema.NoContent,
      error: [PostNotFound, NotYourPost, ProfileRequired, Unauthorized],
    }),
  )
  .middleware(Authentication) {}
