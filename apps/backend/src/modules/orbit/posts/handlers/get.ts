import { Effect, Option } from "effect"
import { PostNotFound } from "../contracts/errors.ts"
import { Viewer } from "../../viewer.ts"
import { Posts } from "../services/posts.ts"

/** GET /posts/:id */
export const get = Effect.fn("orbit.posts.get")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const { userId } = yield* Viewer
  const post = yield* (yield* Posts).findById(params.id, userId)
  if (Option.isNone(post)) return yield* new PostNotFound({ id: params.id })
  return post.value
})
