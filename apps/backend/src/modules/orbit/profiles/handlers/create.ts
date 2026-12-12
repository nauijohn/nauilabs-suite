import { Effect } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import type { NewProfile } from "../contracts/requests.ts"
import { Profiles } from "../services/profiles.ts"

/** POST /profiles/me: the signed-in user sets up their planet. */
export const create = Effect.fn("orbit.profiles.create")(function* ({ payload }: { readonly payload: NewProfile }) {
  const { userId } = yield* CurrentUser
  return yield* (yield* Profiles).create(userId, payload)
})
