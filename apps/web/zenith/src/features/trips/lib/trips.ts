import type { Booking } from '@nauilabs/contracts/zenith/bookings/responses'

/** Sorting and wording for the trips list. Pure. */

export interface TripGroups {
  /** Paid and not yet over, the soonest first. */
  readonly upcoming: ReadonlyArray<Booking>
  /** Still waiting to be paid for. */
  readonly unpaid: ReadonlyArray<Booking>
  /** Paid and over, the latest first. */
  readonly past: ReadonlyArray<Booking>
  /** Cancelled, or holds that ran out. */
  readonly inactive: ReadonlyArray<Booking>
}

export function groupTrips(bookings: ReadonlyArray<Booking>, today: string): TripGroups {
  const soonest = (a: Booking, b: Booking) => a.checkIn.localeCompare(b.checkIn)
  const confirmed = bookings.filter((booking) => booking.status === 'confirmed')
  return {
    upcoming: confirmed.filter((booking) => booking.checkOut > today).sort(soonest),
    unpaid: bookings.filter((booking) => booking.status === 'pending'),
    past: confirmed.filter((booking) => booking.checkOut <= today).sort((a, b) => soonest(b, a)),
    inactive: bookings.filter((booking) => booking.status === 'cancelled' || booking.status === 'expired'),
  }
}

export type StatusTone = 'good' | 'waiting' | 'quiet'

/** A booking's state in a word, and how loudly to say it. Never by colour alone: the word is always shown. */
export function statusWords(booking: Pick<Booking, 'status' | 'checkIn' | 'checkOut'>, today: string): { readonly label: string; readonly tone: StatusTone } {
  if (booking.status === 'pending') return { label: 'Awaiting payment', tone: 'waiting' }
  if (booking.status === 'cancelled') return { label: 'Cancelled', tone: 'quiet' }
  if (booking.status === 'expired') return { label: 'Hold expired', tone: 'quiet' }
  if (booking.checkOut <= today) return { label: 'Completed', tone: 'quiet' }
  if (booking.checkIn <= today) return { label: 'Staying now', tone: 'good' }
  return { label: 'Confirmed', tone: 'good' }
}

/** What cancelling now would mean, in a sentence. */
export function cancelWords(booking: Pick<Booking, 'status' | 'totalCents' | 'refundableCents'>, money: (cents: number) => string): string {
  if (booking.status === 'pending') return 'Nothing has been charged. The nights go back on the calendar.'
  if (booking.refundableCents >= booking.totalCents) return `You’ll be refunded in full: ${money(booking.refundableCents)}.`
  if (booking.refundableCents > 0) {
    return `Check-in is less than a week away, so half is refunded: ${money(booking.refundableCents)} of ${money(booking.totalCents)}.`
  }
  return 'Check-in is too close for a refund.'
}
