import { Clock, Context, Effect, Layer, Option, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import type { Fragment } from "effect/sql/Statement"
import { checkRange, daysUntil, isoDateAt, nightsOf } from "../../dates.ts"
import { withZenithSql } from "../../db.ts"
import { HOLD_MINUTES, releaseExpiredHolds } from "../../holds.ts"
import { cardSummary, PaymentGateway } from "../../payments/services/gateway.ts"
import { StayNotFound } from "../../stays/contracts/errors.ts"
import { StayKind, Terrain } from "../../stays/contracts/responses.ts"
import {
  BookingNotCancellable,
  BookingNotFound,
  BookingNotPayable,
  DatesUnavailable,
  InvalidDates,
  type PaymentDeclined,
  TooManyGuests,
} from "../contracts/errors.ts"
import type { NewBooking, TestCard } from "../contracts/requests.ts"
import { type Booking, BookingStatus } from "../contracts/responses.ts"
import { BookingRow } from "../models/booking.ts"
import { refundCents } from "./policy.ts"

/** One booking as the query returns it, before it is shaped into the API's `Booking`. */
const BookingQueryRow = Schema.Struct({
  id: Schema.String,
  reference: Schema.String,
  status: BookingStatus,
  checkIn: Schema.String,
  checkOut: Schema.String,
  nights: Schema.Number,
  guests: Schema.Number,
  nightlyCents: Schema.Number,
  cleaningCents: Schema.Number,
  totalCents: Schema.Number,
  holdExpiresAt: Schema.NullOr(Schema.String),
  refundedCents: Schema.Number,
  createdAt: Schema.String,
  cancelledAt: Schema.NullOr(Schema.String),
  staySlug: Schema.String,
  stayName: Schema.String,
  stayRegion: Schema.String,
  stayCountry: Schema.String,
  stayKind: StayKind,
  stayTerrain: Terrain,
  stayBortle: Schema.Number,
  currency: Schema.String,
  paymentRef: Schema.NullOr(Schema.String),
  paidBrand: Schema.NullOr(Schema.String),
  paidLast4: Schema.NullOr(Schema.String),
})
type BookingQueryRow = typeof BookingQueryRow.Type
const decodeRows = Schema.decodeUnknownEffect(Schema.Array(BookingQueryRow))

/** What a confirmed booking would get back if cancelled on `today`. */
const refundable = (row: BookingQueryRow, today: string) =>
  row.status === "confirmed" && today < row.checkIn
    ? refundCents({ totalCents: row.totalCents, daysUntilCheckIn: daysUntil(row.checkIn, today) })
    : 0

const toBooking = (row: BookingQueryRow, today: string): Booking => ({
  id: row.id,
  reference: row.reference,
  status: row.status,
  stay: {
    slug: row.staySlug,
    name: row.stayName,
    region: row.stayRegion,
    country: row.stayCountry,
    kind: row.stayKind,
    terrain: row.stayTerrain,
    bortle: row.stayBortle,
  },
  checkIn: row.checkIn,
  checkOut: row.checkOut,
  nights: row.nights,
  guests: row.guests,
  nightlyCents: row.nightlyCents,
  cleaningCents: row.cleaningCents,
  totalCents: row.totalCents,
  currency: row.currency,
  holdExpiresAt: row.holdExpiresAt,
  paidWith: row.paidBrand !== null && row.paidLast4 !== null ? { brand: row.paidBrand, last4: row.paidLast4 } : null,
  refundedCents: row.refundedCents,
  refundableCents: refundable(row, today),
  // A pending booking can always be dropped; a paid one until the day it starts.
  cancellable: row.status === "pending" || (row.status === "confirmed" && today < row.checkIn),
  createdAt: row.createdAt,
  cancelledAt: row.cancelledAt,
})

/** Letters and digits that can't be misread for each other (no 0/O, 1/I/L). */
const REFERENCE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
const newReference = (): string =>
  `ZN-${Array.from(crypto.getRandomValues(new Uint8Array(6)), (byte) => REFERENCE_ALPHABET[byte % REFERENCE_ALPHABET.length]).join("")}`

/**
 * Bookings: holding nights, paying for them, and giving them back.
 *
 * A booking starts `pending` and owns its nights for HOLD_MINUTES. Paying
 * confirms it; an unpaid hold expires. Every method that depends on what is
 * free calls `releaseExpiredHolds` first. Another guest's booking is never
 * told apart from a missing one.
 */
export class Bookings extends Context.Service<
  Bookings,
  {
    /** Holds the nights and answers a pending booking to pay for. */
    readonly create: (
      userId: string,
      input: NewBooking,
    ) => Effect.Effect<Booking, StayNotFound | InvalidDates | TooManyGuests | DatesUnavailable>
    /** The guest's bookings, the latest made first. */
    readonly list: (userId: string) => Effect.Effect<ReadonlyArray<Booking>>
    readonly find: (id: string, userId: string) => Effect.Effect<Option.Option<Booking>>
    /** Charges the card and confirms. A decline leaves the booking pending, to try again. */
    readonly pay: (
      id: string,
      userId: string,
      card: TestCard,
    ) => Effect.Effect<Booking, BookingNotFound | BookingNotPayable | PaymentDeclined>
    /** Gives the nights back; a paid booking is refunded by the policy (./policy.ts). */
    readonly cancel: (id: string, userId: string) => Effect.Effect<Booking, BookingNotFound | BookingNotCancellable>
  }
>()("zenith/Bookings") {
  static readonly layer = withZenithSql(
    Layer.effect(
      Bookings,
      Effect.gen(function* () {
        const sql = yield* SqlClient
        const gateway = yield* PaymentGateway

        const nowMillis = Clock.currentTimeMillis
        const iso = (millis: number) => new Date(millis).toISOString()

        const rows = (where: Fragment) =>
          sql`
            SELECT b.id, b.reference, b.status, b.check_in, b.check_out, b.nights, b.guests,
                   b.nightly_cents, b.cleaning_cents, b.total_cents, b.hold_expires_at, b.refunded_cents,
                   b.created_at, b.cancelled_at,
                   s.slug AS stay_slug, s.name AS stay_name, s.region AS stay_region, s.country AS stay_country,
                   s.kind AS stay_kind, s.terrain AS stay_terrain, s.bortle AS stay_bortle, s.currency,
                   p.provider_ref AS payment_ref, p.brand AS paid_brand, p.last4 AS paid_last4
            FROM bookings b
            JOIN stays s ON s.id = b.stay_id
            LEFT JOIN payments p ON p.booking_id = b.id AND p.status = 'succeeded'
            WHERE ${where}
            ORDER BY b.created_at DESC, b.rowid DESC`.pipe(Effect.flatMap(decodeRows), Effect.orDie)

        /** The guest's own booking, after stale holds are released; 404 otherwise. */
        const own = (id: string, userId: string) =>
          Effect.gen(function* () {
            yield* releaseExpiredHolds(sql)
            const [row] = yield* rows(sql`b.id = ${id} AND b.user_id = ${userId}`)
            return row === undefined ? yield* new BookingNotFound({ id }) : row
          })

        const shaped = (id: string, userId: string) =>
          Effect.gen(function* () {
            const today = isoDateAt(yield* nowMillis)
            const [row] = yield* rows(sql`b.id = ${id} AND b.user_id = ${userId}`)
            return Option.map(Option.fromNullishOr(row), (found) => toBooking(found, today))
          })

        return Bookings.of({
          list: Effect.fn("Bookings.list")(function* (userId) {
            yield* releaseExpiredHolds(sql)
            const today = isoDateAt(yield* nowMillis)
            return (yield* rows(sql`b.user_id = ${userId}`)).map((row) => toBooking(row, today))
          }),

          find: Effect.fn("Bookings.find")(function* (id, userId) {
            yield* releaseExpiredHolds(sql)
            return yield* shaped(id, userId)
          }),

          create: Effect.fn("Bookings.create")(function* (userId, input) {
            const now = yield* nowMillis
            const range = checkRange(input.checkIn, input.checkOut, isoDateAt(now))
            if (!range.ok) return yield* new InvalidDates({ reason: range.reason })

            const [stay] = yield* sql<{ id: string; maxGuests: number; nightlyCents: number; cleaningCents: number }>`
              SELECT id, max_guests, nightly_cents, cleaning_cents FROM stays WHERE slug = ${input.staySlug}`.pipe(Effect.orDie)
            if (stay === undefined) return yield* new StayNotFound({ slug: input.staySlug })
            if (input.guests > stay.maxGuests) return yield* new TooManyGuests({ maxGuests: stay.maxGuests })

            yield* releaseExpiredHolds(sql)

            const row = yield* BookingRow.insert
              .makeEffect({
                reference: newReference(),
                stayId: stay.id,
                userId,
                checkIn: input.checkIn,
                checkOut: input.checkOut,
                nights: range.nights,
                guests: input.guests,
                nightlyCents: stay.nightlyCents,
                cleaningCents: stay.cleaningCents,
                totalCents: range.nights * stay.nightlyCents + stay.cleaningCents,
                status: "pending",
                holdExpiresAt: iso(now + HOLD_MINUTES * 60_000),
                refundedCents: 0,
                cancelledAt: null,
              })
              .pipe(Effect.orDie)
            const encoded = yield* Schema.encodeEffect(BookingRow.insert)(row).pipe(Effect.orDie)
            const nights = nightsOf(input.checkIn, input.checkOut).map((night) => ({ stayId: stay.id, night, bookingId: row.id }))

            // The booking and all of its nights, or none of it. The unique key on
            // (stay_id, night) is the referee: whoever inserts a night second loses.
            yield* sql
              .withTransaction(
                Effect.gen(function* () {
                  yield* sql`INSERT INTO bookings ${sql.insert(encoded)}`.pipe(Effect.orDie)
                  for (const night of nights) yield* sql`INSERT INTO booked_nights ${sql.insert(night)}`
                }),
              )
              .pipe(
                Effect.catchTag("SqlError", (error) =>
                  error.reason._tag === "UniqueViolation" ? Effect.fail(new DatesUnavailable({})) : Effect.die(error),
                ),
              )

            return Option.getOrThrow(yield* shaped(row.id, userId))
          }),

          pay: Effect.fn("Bookings.pay")(function* (id, userId, card) {
            const booking = yield* own(id, userId)
            if (booking.status !== "pending") return yield* new BookingNotPayable({ state: booking.status })

            const attempt = { id: crypto.randomUUID(), bookingId: id, provider: gateway.provider, amountCents: booking.totalCents }
            const at = () => Effect.map(nowMillis, iso)

            // Charge first, outside any transaction: a real provider is a network call.
            const charge = yield* gateway.charge({ amountCents: booking.totalCents, currency: booking.currency, card }).pipe(
              Effect.tapError((declined) =>
                Effect.flatMap(at(), (createdAt) =>
                  sql`INSERT INTO payments ${sql.insert({
                    ...attempt,
                    ...cardSummary(card),
                    providerRef: null,
                    status: "declined",
                    declineReason: declined.reason,
                    createdAt,
                  })}`.pipe(Effect.orDie),
                ),
              ),
            )

            const createdAt = yield* at()
            const confirmed = yield* sql
              .withTransaction(
                Effect.gen(function* () {
                  // Only a booking that is still pending can be confirmed, and only once.
                  const hit = yield* sql`UPDATE bookings SET status = 'confirmed', hold_expires_at = NULL
                                         WHERE id = ${id} AND status = 'pending' RETURNING id`
                  if (hit.length === 0) return false
                  yield* sql`INSERT INTO payments ${sql.insert({
                    ...attempt,
                    brand: charge.brand,
                    last4: charge.last4,
                    providerRef: charge.ref,
                    status: "succeeded",
                    declineReason: null,
                    createdAt,
                  })}`
                  return true
                }),
              )
              .pipe(Effect.orDie)

            if (!confirmed) {
              // The hold was released while the provider was charging. The nights
              // may be someone else's now, so the money goes straight back.
              yield* gateway.refund({ ref: charge.ref, amountCents: booking.totalCents })
              return yield* new BookingNotPayable({ state: "expired" })
            }
            return Option.getOrThrow(yield* shaped(id, userId))
          }),

          cancel: Effect.fn("Bookings.cancel")(function* (id, userId) {
            const booking = yield* own(id, userId)
            const now = yield* nowMillis
            const today = isoDateAt(now)
            const paid = booking.status === "confirmed"
            if (!(booking.status === "pending" || (paid && today < booking.checkIn))) {
              return yield* new BookingNotCancellable({ state: booking.status })
            }

            const refund = refundable(booking, today)
            if (refund > 0 && booking.paymentRef !== null) {
              yield* gateway.refund({ ref: booking.paymentRef, amountCents: refund })
            }

            yield* sql
              .withTransaction(
                Effect.gen(function* () {
                  yield* sql`DELETE FROM booked_nights WHERE booking_id = ${id}`
                  yield* sql`UPDATE bookings SET status = 'cancelled', hold_expires_at = NULL,
                                               cancelled_at = ${iso(now)}, refunded_cents = ${refund}
                             WHERE id = ${id}`
                  yield* sql`UPDATE payments SET refunded_cents = ${refund} WHERE booking_id = ${id} AND status = 'succeeded'`
                }),
              )
              .pipe(Effect.orDie)

            return Option.getOrThrow(yield* shaped(id, userId))
          }),
        })
      }),
    ),
  )
}
