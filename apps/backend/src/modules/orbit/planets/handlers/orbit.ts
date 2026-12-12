import { Effect } from "effect"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { Planets } from "../services/planets.ts"

type Params = { readonly params: { readonly handle: string } }

/** POST /planets/handle/:handle/orbit: the signed-in planet starts orbiting this one. */
export const orbit = Effect.fn("orbit.planets.orbit")(function* ({ params }: Params) {
  const { userId } = yield* CurrentUser
  const planets = yield* Planets
  yield* planets.require(userId)
  return yield* planets.orbit(userId, params.handle)
})

/** DELETE /planets/handle/:handle/orbit: the signed-in planet leaves this one's orbit. */
export const leaveOrbit = Effect.fn("orbit.planets.leaveOrbit")(function* ({ params }: Params) {
  const { userId } = yield* CurrentUser
  const planets = yield* Planets
  yield* planets.require(userId)
  return yield* planets.leaveOrbit(userId, params.handle)
})
