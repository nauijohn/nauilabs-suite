import { Effect, Option } from "effect"
import { ProfileNotFound } from "../contracts/errors.ts"
import { Profiles } from "../services/profiles.ts"

/** GET /profiles/handle/:handle (any case). */
export const byHandle = Effect.fn("orbit.profiles.byHandle")(function* ({ params }: { readonly params: { readonly handle: string } }) {
  const found = yield* (yield* Profiles).findByHandle(params.handle)
  if (Option.isNone(found)) return yield* new ProfileNotFound({})
  return found.value
})
