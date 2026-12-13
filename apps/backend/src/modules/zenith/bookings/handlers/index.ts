import { Effect, Option } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import { BookingNotFound } from "../contracts/errors.ts"
import type { NewBooking, PayBooking } from "../contracts/requests.ts"
import { Bookings } from "../services/bookings.ts"

type WithId = { readonly params: { readonly id: string } }

/** GET /bookings: the signed-in guest's bookings. */
export const list = Effect.fn("zenith.bookings.list")(function* () {
  const { userId } = yield* CurrentUser
  return yield* (yield* Bookings).list(userId)
})

/** GET /bookings/:id */
export const get = Effect.fn("zenith.bookings.get")(function* ({ params }: WithId) {
  const { userId } = yield* CurrentUser
  const booking = yield* (yield* Bookings).find(params.id, userId)
  if (Option.isNone(booking)) return yield* new BookingNotFound({ id: params.id })
  return booking.value
})

/** POST /bookings: starts checkout by holding the nights. */
export const create = Effect.fn("zenith.bookings.create")(function* ({ payload }: { readonly payload: NewBooking }) {
  const { userId } = yield* CurrentUser
  return yield* (yield* Bookings).create(userId, payload)
})

/** POST /bookings/:id/pay */
export const pay = Effect.fn("zenith.bookings.pay")(function* ({ params, payload }: WithId & { readonly payload: PayBooking }) {
  const { userId } = yield* CurrentUser
  return yield* (yield* Bookings).pay(params.id, userId, payload.card)
})

/** POST /bookings/:id/cancel */
export const cancel = Effect.fn("zenith.bookings.cancel")(function* ({ params }: WithId) {
  const { userId } = yield* CurrentUser
  return yield* (yield* Bookings).cancel(params.id, userId)
})

/** Handler table for the routes in ../routes.ts. Bookings is provided app-wide (app.ts appServices). */
export const BookingsHandlersLive = HttpApiBuilder.group(Api, "zenithBookings", (handlers) =>
  handlers.handle("list", list).handle("get", get).handle("create", create).handle("pay", pay).handle("cancel", cancel),
)
