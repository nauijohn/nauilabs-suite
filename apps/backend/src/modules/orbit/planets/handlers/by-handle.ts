import { Effect, Option } from "effect"
import { Viewer } from "../../viewer.ts"
import { PlanetNotFound } from "../contracts/errors.ts"
import { Planets } from "../services/planets.ts"

/** GET /planets/handle/:handle (any case): a planet's profile. */
export const byHandle = Effect.fn("orbit.planets.byHandle")(function* ({ params }: { readonly params: { readonly handle: string } }) {
  const { userId } = yield* Viewer
  const found = yield* (yield* Planets).findByHandle(params.handle, userId)
  if (Option.isNone(found)) return yield* new PlanetNotFound({})
  return found.value
})
