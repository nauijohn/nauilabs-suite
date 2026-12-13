import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api"
import { InvalidDates } from "../bookings/contracts/errors.ts"
import { StayNotFound } from "./contracts/errors.ts"
import { GuestsParam, IsoDate, StayQuery } from "./contracts/requests.ts"
import { Stay } from "./contracts/responses.ts"

/** Public: anyone can browse the catalogue and see which nights are taken. Handlers: ./handlers. */
export class StaysGroup extends HttpApiGroup.make("zenithStays").add(
  HttpApiEndpoint.get("list", "/stays", {
    query: {
      q: Schema.optional(StayQuery),
      checkIn: Schema.optional(IsoDate),
      checkOut: Schema.optional(IsoDate),
      guests: Schema.optional(GuestsParam),
    },
    success: Schema.Array(Stay),
    error: InvalidDates,
  }),
  HttpApiEndpoint.get("get", "/stays/:slug", {
    params: { slug: Schema.String },
    success: Stay,
    error: StayNotFound,
  }),
  HttpApiEndpoint.get("bookedNights", "/stays/:slug/booked-nights", {
    params: { slug: Schema.String },
    success: Schema.Array(IsoDate),
    error: StayNotFound,
  }),
) {}
