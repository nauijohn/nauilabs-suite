import { Effect } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { Planets } from "../../planets/services/planets.ts"
import type { NewLaunch } from "../contracts/requests.ts"
import { Launches } from "../services/launches.ts"

/** POST /launches/:id/echoes: echo back. The signed-in user, who must have a planet, says it. */
export const echo = Effect.fn("orbit.launches.echo")(function* ({
  params,
  payload,
}: {
  readonly params: { readonly id: string }
  readonly payload: NewLaunch
}) {
  const { userId } = yield* CurrentUser
  yield* (yield* Planets).require(userId)
  return yield* (yield* Launches).echo(params.id, userId, payload)
})
