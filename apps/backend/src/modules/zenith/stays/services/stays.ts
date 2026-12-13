import { Clock, Context, Effect, Layer, Option, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import type { Fragment } from "effect/sql/Statement"
import { InvalidDates } from "../../bookings/contracts/errors.ts"
import { checkRange, isoDateAt } from "../../dates.ts"
import { withZenithSql } from "../../db.ts"
import { releaseExpiredHolds } from "../../holds.ts"
import { StayNotFound } from "../contracts/errors.ts"
import { Stay } from "../contracts/responses.ts"

/** What a search can narrow by. Dates come as a pair or not at all. */
export interface StaySearch {
  readonly q?: string | undefined
  readonly checkIn?: string | undefined
  readonly checkOut?: string | undefined
  readonly guests?: number | undefined
}

/** A stay as stored: the amenities are a JSON array in a TEXT column. */
const StayRow = Schema.Struct({ ...Stay.fields, amenities: Schema.String })
const decodeRows = Schema.decodeUnknownEffect(Schema.Array(StayRow))
const toStay = (row: typeof StayRow.Type): Stay => ({ ...row, amenities: JSON.parse(row.amenities) as ReadonlyArray<string> })

/** Makes `%`, `_` and `\` match themselves in a LIKE pattern (with ESCAPE '\'). */
const likeLiteral = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`)

/** The catalogue: what there is to book, and which nights are already taken. */
export class Stays extends Context.Service<
  Stays,
  {
    /** Stays matching the search, in catalogue order. With dates, only the ones free for every night. */
    readonly list: (search: StaySearch) => Effect.Effect<ReadonlyArray<Stay>, InvalidDates>
    readonly findBySlug: (slug: string) => Effect.Effect<Option.Option<Stay>>
    /** The nights from today on that someone holds or has booked, in order. */
    readonly bookedNights: (slug: string) => Effect.Effect<ReadonlyArray<string>, StayNotFound>
  }
>()("zenith/Stays") {
  static readonly layer = withZenithSql(
    Layer.effect(
      Stays,
      Effect.gen(function* () {
        const sql = yield* SqlClient

        const select = (where: Fragment) =>
          sql`
            SELECT s.id, s.slug, s.name, s.kind, s.terrain, s.region, s.country, s.summary, s.description, s.bortle,
                   s.max_guests, s.bedrooms, s.beds, s.amenities, s.nightly_cents, s.cleaning_cents, s.currency,
                   s.latitude, s.longitude
            FROM stays s
            WHERE ${where}
            ORDER BY s.position`.pipe(
            Effect.flatMap(decodeRows),
            Effect.map((rows) => rows.map(toStay)),
            Effect.orDie,
          )

        const findBySlug = (slug: string) => select(sql`s.slug = ${slug}`).pipe(Effect.map((rows) => Option.fromNullishOr(rows[0])))
        const today = Effect.map(Clock.currentTimeMillis, isoDateAt)

        return Stays.of({
          findBySlug,
          list: Effect.fn("Stays.list")(function* ({ q, checkIn, checkOut, guests }) {
            const filters: Array<Fragment> = [sql`1 = 1`]

            const term = (q ?? "").trim().toLowerCase()
            if (term !== "") {
              const contains = `%${likeLiteral(term)}%`
              filters.push(sql`(lower(s.name) LIKE ${contains} ESCAPE '\\'
                             OR lower(s.region) LIKE ${contains} ESCAPE '\\'
                             OR lower(s.country) LIKE ${contains} ESCAPE '\\')`)
            }

            if (guests !== undefined) filters.push(sql`s.max_guests >= ${guests}`)

            if (checkIn !== undefined || checkOut !== undefined) {
              if (checkIn === undefined || checkOut === undefined) return yield* new InvalidDates({ reason: "half-a-range" })
              const range = checkRange(checkIn, checkOut, yield* today)
              if (!range.ok) return yield* new InvalidDates({ reason: range.reason })
              yield* releaseExpiredHolds(sql)
              filters.push(sql`NOT EXISTS (SELECT 1 FROM booked_nights n
                                           WHERE n.stay_id = s.id AND n.night >= ${checkIn} AND n.night < ${checkOut})`)
            }

            return yield* select(sql.and(filters))
          }),
          bookedNights: Effect.fn("Stays.bookedNights")(function* (slug) {
            const stay = yield* findBySlug(slug)
            if (Option.isNone(stay)) return yield* new StayNotFound({ slug })
            yield* releaseExpiredHolds(sql)
            const rows = yield* sql<{ night: string }>`
              SELECT night FROM booked_nights WHERE stay_id = ${stay.value.id} AND night >= ${yield* today} ORDER BY night`.pipe(
              Effect.orDie,
            )
            return rows.map((row) => row.night)
          }),
        })
      }),
    ),
  )
}
