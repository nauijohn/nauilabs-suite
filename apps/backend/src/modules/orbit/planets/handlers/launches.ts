import { Effect, Option } from "effect"
import { Launches } from "../../launches/services/launches.ts"
import { Viewer } from "../../viewer.ts"
import { PlanetNotFound } from "../contracts/errors.ts"
import { Planets } from "../services/planets.ts"

/** GET /planets/handle/:handle/launches: what a planet has launched, newest first. */
export const launches = Effect.fn("orbit.planets.launches")(function* ({ params }: { readonly params: { readonly handle: string } }) {
  const { userId } = yield* Viewer
  const planet = yield* (yield* Planets).findByHandle(params.handle)
  if (Option.isNone(planet)) return yield* new PlanetNotFound({})
  return yield* (yield* Launches).byPlanet(planet.value.userId, userId)
})
