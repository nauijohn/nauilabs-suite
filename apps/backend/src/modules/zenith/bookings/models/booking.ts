import { Schema } from "effect"
import { Model } from "effect/schema"
import { BookingStatus } from "../contracts/responses.ts"

/**
 * A row of `bookings` in the Zenith database. API responses use `Booking`
 * from the contracts, which adds the stay, the card that paid and what a
 * cancellation would refund.
 */
export const BookingId = Schema.String.pipe(Schema.brand("BookingId"))
export type BookingId = typeof BookingId.Type

export class BookingRow extends Model.Class<BookingRow>("BookingRow")({
  id: Model.UuidV4Insert(BookingId),
  /** The short code a guest quotes: "ZN-7F3K2Q". */
  reference: Schema.String,
  stayId: Schema.String,
  /** A platform user id. */
  userId: Schema.String,
  checkIn: Schema.String,
  checkOut: Schema.String,
  nights: Schema.Number,
  guests: Schema.Number,
  /** The stay's prices when the booking was made. */
  nightlyCents: Schema.Number,
  cleaningCents: Schema.Number,
  totalCents: Schema.Number,
  status: BookingStatus,
  /** Set exactly while the booking is pending. */
  holdExpiresAt: Schema.NullOr(Schema.String),
  refundedCents: Schema.Number,
  createdAt: Model.DateTimeInsert,
  cancelledAt: Schema.NullOr(Schema.String),
}) {}
