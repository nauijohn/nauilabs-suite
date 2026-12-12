import { Effect } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { Planets } from "../../planets/services/planets.ts"
import { Launches } from "../services/launches.ts"

/** DELETE /launches/:id: the author removes their launch (soft delete). */
export const remove = Effect.fn("orbit.launches.remove")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const { userId } = yield* CurrentUser
  yield* (yield* Planets).require(userId)
  yield* (yield* Launches).remove(params.id, userId)
})
