import { Effect } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { Profiles } from "../../profiles/services/profiles.ts"
import { Posts } from "../services/posts.ts"

/** DELETE /posts/:id: the author removes their post (soft delete). */
export const remove = Effect.fn("orbit.posts.remove")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const { userId } = yield* CurrentUser
  yield* (yield* Profiles).require(userId)
  yield* (yield* Posts).remove(params.id, userId)
})
