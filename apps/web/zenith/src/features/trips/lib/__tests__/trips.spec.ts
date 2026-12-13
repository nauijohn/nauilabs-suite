import type { Booking } from '@nauilabs/contracts/zenith/bookings/responses'
import { describe, expect, it } from 'vitest'

import { formatMoney } from '#lib/money'

import { cancelWords, groupTrips, statusWords } from '../trips'

const booking = (over: Partial<Booking>): Booking => ({
  id: over.id ?? 'b',
  reference: 'ZN-ABC234',
  status: 'confirmed',
  stay: { slug: 's', name: 'Stay', region: 'Somewhere', country: 'Australia', kind: 'cabin', terrain: 'alpine', bortle: 1 },
  checkIn: '2026-03-10',
  checkOut: '2026-03-13',
  nights: 3,
  guests: 2,
  nightlyCents: 28_500,
  cleaningCents: 6_000,
  totalCents: 91_500,
  currency: 'AUD',
  holdExpiresAt: null,
  paidWith: { brand: 'visa', last4: '4242' },
  refundedCents: 0,
  refundableCents: 91_500,
  cancellable: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  cancelledAt: null,
  ...over,
})

describe('the trips list', () => {
  it('sorts bookings into upcoming, unpaid, past and inactive', () => {
    const groups = groupTrips(
      [
        booking({ id: 'later', checkIn: '2026-05-01', checkOut: '2026-05-03' }),
        booking({ id: 'soon' }),
        booking({ id: 'old', checkIn: '2026-01-02', checkOut: '2026-01-04' }),
        booking({ id: 'older', checkIn: '2025-12-02', checkOut: '2025-12-04' }),
        booking({ id: 'hold', status: 'pending' }),
        booking({ id: 'gone', status: 'cancelled' }),
        booking({ id: 'lapsed', status: 'expired' }),
      ],
      '2026-03-01',
    )
    expect(groups.upcoming.map((b) => b.id)).toEqual(['soon', 'later'])
    expect(groups.unpaid.map((b) => b.id)).toEqual(['hold'])
    expect(groups.past.map((b) => b.id)).toEqual(['old', 'older'])
    expect(groups.inactive.map((b) => b.id)).toEqual(['gone', 'lapsed'])
  })

  it('a stay is upcoming until the morning of check-out', () => {
    expect(groupTrips([booking({})], '2026-03-12').upcoming).toHaveLength(1)
    expect(groupTrips([booking({})], '2026-03-13').past).toHaveLength(1)
  })

  it('names each state', () => {
    expect(statusWords(booking({}), '2026-03-01')).toEqual({ label: 'Confirmed', tone: 'good' })
    expect(statusWords(booking({}), '2026-03-11').label).toBe('Staying now')
    expect(statusWords(booking({}), '2026-03-13').label).toBe('Completed')
    expect(statusWords(booking({ status: 'pending' }), '2026-03-01')).toEqual({ label: 'Awaiting payment', tone: 'waiting' })
    expect(statusWords(booking({ status: 'expired' }), '2026-03-01').label).toBe('Hold expired')
    expect(statusWords(booking({ status: 'cancelled' }), '2026-03-01').label).toBe('Cancelled')
  })

  it('says what cancelling would refund', () => {
    expect(cancelWords(booking({}), formatMoney)).toBe('You’ll be refunded in full: $915.')
    expect(cancelWords(booking({ refundableCents: 45_750 }), formatMoney)).toMatch(/half is refunded: \$457.50 of \$915/)
    expect(cancelWords(booking({ refundableCents: 0 }), formatMoney)).toMatch(/too close/)
    expect(cancelWords(booking({ status: 'pending' }), formatMoney)).toMatch(/Nothing has been charged/)
  })
})
