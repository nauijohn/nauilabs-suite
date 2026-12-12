import { Effect, Option } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { ProfileNotFound } from "../contracts/errors.ts"
import { Profiles } from "../services/profiles.ts"

/** GET /profiles/me: 404 profile-not-found means "set up your planet". */
export const me = Effect.fn("orbit.profiles.me")(function* () {
  const { userId } = yield* CurrentUser
  const found = yield* (yield* Profiles).findByUserId(userId)
  if (Option.isNone(found)) return yield* new ProfileNotFound({})
  return found.value
})
