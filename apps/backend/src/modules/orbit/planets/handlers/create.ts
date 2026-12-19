import { Effect } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import type { NewPlanet } from "../contracts/requests.ts"
import { Planets } from "../services/planets.ts"

/** POST /planets/me: the signed-in user sets up their planet. */
export const create = Effect.fn("orbit.planets.create")(function* ({ payload }: { readonly payload: NewPlanet }) {
  const { userId } = yield* CurrentUser
  return yield* (yield* Planets).create(userId, payload)
})
