import { Effect, Option } from "effect"
import { PostNotFound } from "../contracts/errors.ts"
import { Posts } from "../services/posts.ts"

/** POST /posts/:id/like */
export const like = Effect.fn("tangent.posts.like")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const post = yield* (yield* Posts).like(params.id)
  if (Option.isNone(post)) return yield* new PostNotFound({ id: params.id })
  return post.value
})
