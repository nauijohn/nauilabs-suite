import { Effect } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { Profiles } from "../../profiles/services/profiles.ts"
import type { NewPost } from "../contracts/requests.ts"
import { Posts } from "../services/posts.ts"

/** POST /posts: the signed-in user, who must have a planet, is the author. */
export const create = Effect.fn("orbit.posts.create")(function* ({ payload }: { readonly payload: NewPost }) {
  const { userId } = yield* CurrentUser
  yield* (yield* Profiles).require(userId)
  return yield* (yield* Posts).create(userId, payload)
})
