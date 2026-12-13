import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"

/** No such booking, or it belongs to someone else: the two are not told apart. */
export class BookingNotFound extends HttpApiError.Problem<BookingNotFound>()(
  "BookingNotFound",
  { type: problemType("booking-not-found"), status: 404, title: "Booking not found" },
  { id: Schema.String },
) {}

export const InvalidDatesReason = Schema.Literals(["not-a-date", "out-before-in", "in-the-past", "too-long", "too-far-ahead", "half-a-range"])
export type InvalidDatesReason = typeof InvalidDatesReason.Type

/** The dates can't be booked, whoever asks: see `reason`. */
export class InvalidDates extends HttpApiError.Problem<InvalidDates>()(
  "InvalidDates",
  { type: problemType("invalid-dates"), status: 422, title: "Those dates can’t be booked" },
  { reason: InvalidDatesReason },
) {}

export class TooManyGuests extends HttpApiError.Problem<TooManyGuests>()(
  "TooManyGuests",
  { type: problemType("too-many-guests"), status: 422, title: "Too many guests for this stay" },
  { maxGuests: Schema.Number },
) {}

/** Someone else holds or has booked at least one of the nights. */
export class DatesUnavailable extends HttpApiError.Problem<DatesUnavailable>()(
  "DatesUnavailable",
  { type: problemType("dates-unavailable"), status: 409, title: "Those nights were just taken" },
  {},
) {}

/** Paying needs a pending booking whose hold hasn't run out. */
export class BookingNotPayable extends HttpApiError.Problem<BookingNotPayable>()(
  "BookingNotPayable",
  { type: problemType("booking-not-payable"), status: 409, title: "This booking can’t be paid for" },
  { state: Schema.String },
) {}

/** Already cancelled or expired, or the stay has started. */
export class BookingNotCancellable extends HttpApiError.Problem<BookingNotCancellable>()(
  "BookingNotCancellable",
  { type: problemType("booking-not-cancellable"), status: 409, title: "This booking can’t be cancelled" },
  { state: Schema.String },
) {}

export const DeclineReason = Schema.Literals(["card-declined", "insufficient-funds", "expired-card", "not-a-test-card"])
export type DeclineReason = typeof DeclineReason.Type

/** The provider refused the card. The booking stays pending, so another card can be tried. */
export class PaymentDeclined extends HttpApiError.Problem<PaymentDeclined>()(
  "PaymentDeclined",
  { type: problemType("payment-declined"), status: 402, title: "The card was declined" },
  { reason: DeclineReason },
) {}
