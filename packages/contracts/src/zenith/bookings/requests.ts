import { Schema } from "effect"
import { IsoDate } from "@nauilabs/contracts/zenith/stays/requests"

/** Request bodies for /api/zenith/v1/bookings routes. */

/** The most guests any booking can ask for; each stay has its own, lower limit. */
export const MAX_GUESTS = 16

/** Starting checkout: the guest is whoever is signed in. `checkOut` is the morning they leave. */
export const NewBooking = Schema.Struct({
  staySlug: Schema.String,
  checkIn: IsoDate,
  checkOut: IsoDate,
  guests: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: MAX_GUESTS })),
})
export type NewBooking = typeof NewBooking.Type

/**
 * A card for the sandbox payment provider. Only the published test numbers
 * are accepted (see TEST_CARDS); the server keeps the brand and last four
 * digits and nothing else. With a real provider this body becomes a
 * payment-method id that the provider's own form produced, so card numbers
 * never reach this API.
 */
export const TestCard = Schema.Struct({
  /** Digits only, 12 to 19 of them. */
  number: Schema.String.check(Schema.isPattern(/^\d{12,19}$/)),
  expMonth: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 12 })),
  /** Four digits. */
  expYear: Schema.Int.check(Schema.isBetween({ minimum: 2000, maximum: 2100 })),
  cvc: Schema.String.check(Schema.isPattern(/^\d{3,4}$/)),
  name: Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(80)),
})
export type TestCard = typeof TestCard.Type

export const PayBooking = Schema.Struct({ card: TestCard })
export type PayBooking = typeof PayBooking.Type

/** The sandbox's cards. Any other number is refused as `not-a-test-card`. */
export const TEST_CARDS = {
  succeeds: "4242424242424242",
  declined: "4000000000000002",
  insufficientFunds: "4000000000009995",
} as const
