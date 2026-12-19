import { Effect, Option } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { Planets } from "../../planets/services/planets.ts"
import { LaunchNotFound } from "../contracts/errors.ts"
import { Launches } from "../services/launches.ts"

/** DELETE /launches/:id/resonance: take a resonance back (idempotent). */
export const unresonate = Effect.fn("orbit.launches.unresonate")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const { userId } = yield* CurrentUser
  yield* (yield* Planets).require(userId)
  const launch = yield* (yield* Launches).unresonate(params.id, userId)
  if (Option.isNone(launch)) return yield* new LaunchNotFound({ id: params.id })
  return launch.value
})
