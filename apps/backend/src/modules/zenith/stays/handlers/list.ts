import { Effect } from "effect"
import { Stays } from "../services/stays.ts"

/** GET /stays?q=&checkIn=&checkOut=&guests=: the catalogue, narrowed. Dates come as a pair. */
export const list = Effect.fn("zenith.stays.list")(function* ({
  query,
}: {
  readonly query: {
    readonly q?: string | undefined
    readonly checkIn?: string | undefined
    readonly checkOut?: string | undefined
    readonly guests?: string | undefined
  }
}) {
  return yield* (yield* Stays).list({
    q: query.q,
    checkIn: query.checkIn,
    checkOut: query.checkOut,
    guests: query.guests === undefined ? undefined : Number(query.guests),
  })
})
