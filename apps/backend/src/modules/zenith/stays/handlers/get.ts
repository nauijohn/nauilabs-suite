import { Effect, Option } from "effect"
import { StayNotFound } from "../contracts/errors.ts"
import { Stays } from "../services/stays.ts"

/** GET /stays/:slug */
export const get = Effect.fn("zenith.stays.get")(function* ({ params }: { readonly params: { readonly slug: string } }) {
  const stay = yield* (yield* Stays).findBySlug(params.slug)
  if (Option.isNone(stay)) return yield* new StayNotFound({ slug: params.slug })
  return stay.value
})
