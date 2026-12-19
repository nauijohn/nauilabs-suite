import { Effect } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { Planets } from "../../planets/services/planets.ts"
import type { NewLaunch } from "../contracts/requests.ts"
import { Launches } from "../services/launches.ts"

/** POST /launches: the signed-in user, who must have a planet, is the author. */
export const create = Effect.fn("orbit.launches.create")(function* ({ payload }: { readonly payload: NewLaunch }) {
  const { userId } = yield* CurrentUser
  yield* (yield* Planets).require(userId)
  return yield* (yield* Launches).create(userId, payload)
})
