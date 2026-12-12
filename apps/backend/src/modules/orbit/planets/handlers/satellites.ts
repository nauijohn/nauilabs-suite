import { Effect, Option } from "effect"
import { Viewer } from "../../viewer.ts"
import { PlanetNotFound } from "../contracts/errors.ts"
import { Planets } from "../services/planets.ts"

/** GET /planets/handle/:handle/satellites: who orbits a planet, the latest to join first. */
export const satellites = Effect.fn("orbit.planets.satellites")(function* ({ params }: { readonly params: { readonly handle: string } }) {
  const { userId } = yield* Viewer
  const planets = yield* Planets
  const planet = yield* planets.findByHandle(params.handle)
  if (Option.isNone(planet)) return yield* new PlanetNotFound({})
  return yield* planets.satellites(planet.value.userId, userId)
})
