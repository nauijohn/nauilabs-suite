import { Effect, Option } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { PlanetNotFound } from "../contracts/errors.ts"
import { Planets } from "../services/planets.ts"

/** GET /planets/me: 404 planet-not-found means "set up your planet". */
export const me = Effect.fn("orbit.planets.me")(function* () {
  const { userId } = yield* CurrentUser
  const found = yield* (yield* Planets).findByUserId(userId)
  if (Option.isNone(found)) return yield* new PlanetNotFound({})
  return found.value
})
