import { NewBooking as NewBookingSchema, PayBooking as PayBookingSchema, type TestCard } from '@nauilabs/contracts/zenith/bookings/requests'
import { Booking as BookingSchema } from '@nauilabs/contracts/zenith/bookings/responses'
import { mutationOptions, type QueryClient, queryOptions } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Schema } from 'effect'

import { zenithApi } from '#apis/zenith.api'

import { stayKeys } from './stays.service'

/** `/api/zenith/v1/bookings`: your reservations. Every route needs a session. */

export type Booking = typeof BookingSchema.Type
export type NewBooking = typeof NewBookingSchema.Type

const decodeBooking = Schema.decodeUnknownSync(BookingSchema)
const decodeBookings = Schema.decodeUnknownSync(Schema.Array(BookingSchema))
const encodeNewBooking = Schema.encodeSync(NewBookingSchema)
const encodePay = Schema.encodeSync(PayBookingSchema)

export const bookingKeys = {
  all: ['zenith-bookings'] as const,
  mine: () => [...bookingKeys.all, 'mine'] as const,
  byId: (id: string) => [...bookingKeys.all, 'id', id] as const,
}

/**
 * Puts the server's answer where that booking is cached, and marks stale
 * everything it may have changed: your list, and which nights are free.
 */
function settle(client: QueryClient, booking: Booking) {
  client.setQueryData(bookingKeys.byId(booking.id), booking)
  return Promise.all([
    client.invalidateQueries({ queryKey: bookingKeys.mine() }),
    client.invalidateQueries({ queryKey: stayKeys.bookedNights(booking.stay.slug) }),
    client.invalidateQueries({ queryKey: [...stayKeys.all, 'search'] }),
  ])
}

/** `GET /bookings`: your bookings, the latest made first. */
export function getTrips() {
  return queryOptions({
    queryKey: bookingKeys.mine(),
    queryFn: async (): Promise<ReadonlyArray<Booking>> => {
      const { data } = await zenithApi.get<unknown>('/bookings')
      return decodeBookings(data)
    },
  })
}

/** `GET /bookings/:id`: one of your bookings, or `null` when it isn't yours or doesn't exist. */
export function getBooking(id: string) {
  return queryOptions({
    queryKey: bookingKeys.byId(id),
    queryFn: async (): Promise<Booking | null> => {
      try {
        const { data } = await zenithApi.get<unknown>(`/bookings/${encodeURIComponent(id)}`)
        return decodeBooking(data)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) return null
        throw error
      }
    },
    retry: (failureCount, error) => failureCount < 3 && !(isAxiosError(error) && error.response?.status === 404),
  })
}

/** `POST /bookings`: holds the nights for 15 minutes and answers a booking to pay for. */
export function reserve() {
  return mutationOptions({
    mutationKey: [...bookingKeys.all, 'reserve'],
    mutationFn: async (input: NewBooking) => {
      const { data } = await zenithApi.post<unknown>('/bookings', encodeNewBooking(input))
      return decodeBooking(data)
    },
    onSuccess: (booking, _input, _result, { client }) => settle(client, booking),
    // A refusal usually means the nights were just taken: show the calendar as it is now.
    onError: (_error, input, _result, { client }) => client.invalidateQueries({ queryKey: stayKeys.bookedNights(input.staySlug) }),
  })
}

/** `POST /bookings/:id/pay`: charges the card and confirms the booking. */
export function payBooking(id: string) {
  return mutationOptions({
    mutationKey: [...bookingKeys.all, 'pay', id],
    mutationFn: async (card: TestCard) => {
      const { data } = await zenithApi.post<unknown>(`/bookings/${encodeURIComponent(id)}/pay`, encodePay({ card }))
      return decodeBooking(data)
    },
    onSuccess: (booking, _card, _result, { client }) => settle(client, booking),
    // A hold that ran out changes the booking; read it again so the page says so.
    onError: (_error, _card, _result, { client }) => client.invalidateQueries({ queryKey: bookingKeys.byId(id) }),
  })
}

/** `POST /bookings/:id/cancel`: gives the nights back, with a refund when one is due. */
export function cancelBooking(id: string) {
  return mutationOptions({
    mutationKey: [...bookingKeys.all, 'cancel', id],
    mutationFn: async () => {
      const { data } = await zenithApi.post<unknown>(`/bookings/${encodeURIComponent(id)}/cancel`)
      return decodeBooking(data)
    },
    onSuccess: (booking, _input, _result, { client }) => settle(client, booking),
  })
}
