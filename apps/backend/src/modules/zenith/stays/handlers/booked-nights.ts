import { Effect } from "effect"
import { Stays } from "../services/stays.ts"

/** GET /stays/:slug/booked-nights: the nights the calendar greys out. */
export const bookedNights = Effect.fn("zenith.stays.bookedNights")(function* ({ params }: { readonly params: { readonly slug: string } }) {
  return yield* (yield* Stays).bookedNights(params.slug)
})
