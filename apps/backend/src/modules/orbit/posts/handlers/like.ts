import { Effect, Option } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { Profiles } from "../../profiles/services/profiles.ts"
import { PostNotFound } from "../contracts/errors.ts"
import { Posts } from "../services/posts.ts"

/** POST /posts/:id/like: resonate (idempotent). */
export const like = Effect.fn("orbit.posts.like")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const { userId } = yield* CurrentUser
  yield* (yield* Profiles).require(userId)
  const post = yield* (yield* Posts).like(params.id, userId)
  if (Option.isNone(post)) return yield* new PostNotFound({ id: params.id })
  return post.value
})
