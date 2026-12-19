import { nightsBetween } from '#lib/dates'

export interface Quote {
  readonly nights: number
  readonly nightsCents: number
  readonly cleaningCents: number
  readonly totalCents: number
}

/**
 * What a stay will cost, for showing before checkout. The server works the
 * total out again when the booking is made, and its answer is the one charged.
 */
export function quote(stay: { readonly nightlyCents: number; readonly cleaningCents: number }, checkIn: string, checkOut: string): Quote {
  const nights = Math.max(0, nightsBetween(checkIn, checkOut))
  const nightsCents = nights * stay.nightlyCents
  return { nights, nightsCents, cleaningCents: stay.cleaningCents, totalCents: nightsCents + stay.cleaningCents }
}
