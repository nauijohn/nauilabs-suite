import { Effect, Option } from "effect"
import { PlanetNotFound } from "../contracts/errors.ts"
import { Planets } from "../services/planets.ts"

/** GET /planets/handle/:handle (any case). */
export const byHandle = Effect.fn("orbit.planets.byHandle")(function* ({ params }: { readonly params: { readonly handle: string } }) {
  const found = yield* (yield* Planets).findByHandle(params.handle)
  if (Option.isNone(found)) return yield* new PlanetNotFound({})
  return found.value
})
