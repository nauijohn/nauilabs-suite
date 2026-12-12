import { Effect, Option } from "effect"
import { PostNotFound } from "../contracts/errors.ts"
import { Posts } from "../services/posts.ts"

/** GET /posts/:id */
export const get = Effect.fn("tangent.posts.get")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const post = yield* (yield* Posts).findById(params.id)
  if (Option.isNone(post)) return yield* new PostNotFound({ id: params.id })
  return post.value
})
