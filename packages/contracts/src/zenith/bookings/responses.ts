import { Schema } from "effect"
import { IsoDate } from "@nauilabs/contracts/zenith/stays/requests"
import { StayKind, Terrain } from "@nauilabs/contracts/zenith/stays/responses"

/**
 * `pending`: nights held while the guest pays. `confirmed`: paid.
 * `cancelled`: the guest cancelled. `expired`: the hold ran out unpaid.
 */
export const BookingStatus = Schema.Literals(["pending", "confirmed", "cancelled", "expired"])
export type BookingStatus = typeof BookingStatus.Type

/** A booking, as its guest sees it. Prices are the ones in force when it was made. */
export const Booking = Schema.Struct({
  id: Schema.String,
  /** A short code to quote: "ZN-7F3K2Q". */
  reference: Schema.String,
  status: BookingStatus,
  /** Enough of the stay to show the booking without a second request. */
  stay: Schema.Struct({
    slug: Schema.String,
    name: Schema.String,
    region: Schema.String,
    country: Schema.String,
    kind: StayKind,
    terrain: Terrain,
    bortle: Schema.Number,
  }),
  checkIn: IsoDate,
  /** The morning the guest leaves: the last night is the one before. */
  checkOut: IsoDate,
  nights: Schema.Number,
  guests: Schema.Number,
  nightlyCents: Schema.Number,
  cleaningCents: Schema.Number,
  totalCents: Schema.Number,
  currency: Schema.String,
  /** ISO-8601 timestamp the hold on the nights ends; null unless `pending`. */
  holdExpiresAt: Schema.NullOr(Schema.String),
  /** The card that paid; null until it is paid. */
  paidWith: Schema.NullOr(Schema.Struct({ brand: Schema.String, last4: Schema.String })),
  /** What came back when it was cancelled. */
  refundedCents: Schema.Number,
  /** What would come back if it were cancelled now; 0 when it can't be. */
  refundableCents: Schema.Number,
  /** Whether cancelling is still possible. */
  cancellable: Schema.Boolean,
  createdAt: Schema.String,
  cancelledAt: Schema.NullOr(Schema.String),
})
export type Booking = typeof Booking.Type
