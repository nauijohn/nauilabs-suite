import { describe, expect, it } from 'vitest'

import { canCheckIn, isSelectable, nextRange, rangeIsFree, validRange } from '../range'

const rules = { today: '2026-03-01', booked: new Set(['2026-03-10', '2026-03-11']) }

describe('picking a stay on the calendar', () => {
  it('the first press sets check-in, the second check-out', () => {
    const first = nextRange({}, '2026-03-04', rules)
    expect(first).toEqual({ checkIn: '2026-03-04' })
    expect(nextRange(first, '2026-03-07', rules)).toEqual({ checkIn: '2026-03-04', checkOut: '2026-03-07' })
  })

  it('pressing a day on or before check-in starts again from there', () => {
    expect(nextRange({ checkIn: '2026-03-04' }, '2026-03-02', rules)).toEqual({ checkIn: '2026-03-02' })
    expect(nextRange({ checkIn: '2026-03-04' }, '2026-03-04', rules)).toEqual({ checkIn: '2026-03-04' })
  })

  it('a finished stay is replaced by the next press', () => {
    expect(nextRange({ checkIn: '2026-03-04', checkOut: '2026-03-07' }, '2026-03-20', rules)).toEqual({ checkIn: '2026-03-20' })
  })

  it('you can leave on the morning someone else arrives', () => {
    expect(nextRange({ checkIn: '2026-03-08' }, '2026-03-10', rules)).toEqual({ checkIn: '2026-03-08', checkOut: '2026-03-10' })
    expect(isSelectable('2026-03-10', { checkIn: '2026-03-08' }, rules)).toBe(true)
  })

  it('a stay can never run across a taken night', () => {
    expect(rangeIsFree('2026-03-08', '2026-03-13', rules)).toBe(false)
    // Pressing past the taken nights starts a new stay there instead.
    expect(nextRange({ checkIn: '2026-03-08' }, '2026-03-13', rules)).toEqual({ checkIn: '2026-03-13' })
    // Pressing a taken night that can't be a check-out changes nothing.
    expect(nextRange({ checkIn: '2026-03-08' }, '2026-03-11', rules)).toEqual({ checkIn: '2026-03-08' })
  })

  it('taken and past days can’t be arrived on', () => {
    expect(canCheckIn('2026-03-10', rules)).toBe(false)
    expect(canCheckIn('2026-02-28', rules)).toBe(false)
    expect(canCheckIn('2026-03-01', rules)).toBe(true)
    expect(isSelectable('2026-03-10', {}, rules)).toBe(false)
    expect(nextRange({}, '2026-03-10', rules)).toEqual({})
  })

  it('a stay is at most 28 nights, and within a year', () => {
    expect(rangeIsFree('2026-04-01', '2026-04-29', rules)).toBe(true)
    expect(rangeIsFree('2026-04-01', '2026-04-30', rules)).toBe(false)
    expect(rangeIsFree('2027-02-27', '2027-03-03', rules)).toBe(false)
    expect(canCheckIn('2027-03-01', rules)).toBe(false)
  })

  it('dates from a link are dropped when they can no longer be booked', () => {
    expect(validRange({ checkIn: '2026-03-04', checkOut: '2026-03-07' }, rules)).toEqual({ checkIn: '2026-03-04', checkOut: '2026-03-07' })
    expect(validRange({ checkIn: '2026-03-09', checkOut: '2026-03-12' }, rules)).toEqual({})
    expect(validRange({ checkIn: '2026-03-04' }, rules)).toEqual({})
  })
})
