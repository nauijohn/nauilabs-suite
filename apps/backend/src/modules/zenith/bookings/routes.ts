import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { Unauthorized } from "../../../platform/auth/contracts/errors.ts"
import { Authentication } from "../../../platform/auth/security.ts"
import { StayNotFound } from "../stays/contracts/errors.ts"
import {
  BookingNotCancellable,
  BookingNotFound,
  BookingNotPayable,
  DatesUnavailable,
  InvalidDates,
  PaymentDeclined,
  TooManyGuests,
} from "./contracts/errors.ts"
import { NewBooking, PayBooking } from "./contracts/requests.ts"
import { Booking } from "./contracts/responses.ts"

/** Your bookings: every route needs the access cookie, and only ever sees your own. Handlers: ./handlers. */
export class BookingsGroup extends HttpApiGroup.make("zenithBookings")
  .add(
    HttpApiEndpoint.get("list", "/bookings", { success: Schema.Array(Booking), error: Unauthorized }),
    HttpApiEndpoint.get("get", "/bookings/:id", {
      params: { id: Schema.String },
      success: Booking,
      error: [BookingNotFound, Unauthorized],
    }),
    HttpApiEndpoint.post("create", "/bookings", {
      payload: NewBooking,
      success: Booking.pipe(HttpApiSchema.status(201)),
      error: [StayNotFound, InvalidDates, TooManyGuests, DatesUnavailable, Unauthorized],
    }),
    HttpApiEndpoint.post("pay", "/bookings/:id/pay", {
      params: { id: Schema.String },
      payload: PayBooking,
      success: Booking,
      error: [BookingNotFound, BookingNotPayable, PaymentDeclined, Unauthorized],
    }),
    HttpApiEndpoint.post("cancel", "/bookings/:id/cancel", {
      params: { id: Schema.String },
      success: Booking,
      error: [BookingNotFound, BookingNotCancellable, Unauthorized],
    }),
  )
  .middleware(Authentication) {}
