import { describe, expect, it } from 'vitest'

import { addDays, formatDay, formatRange, fromIso, isIsoDate, nightsBetween, nightsOf, toIso, todayIso } from '../dates'
import { formatMoney, plural } from '../money'

describe('dates', () => {
  it('a local Date and its ISO date round-trip, whatever the time of day', () => {
    expect(toIso(fromIso('2026-03-01'))).toBe('2026-03-01')
    expect(toIso(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
  })

  it('today is the UTC date, as the server counts it', () => {
    expect(todayIso(new Date('2026-03-10T23:30:00Z'))).toBe('2026-03-10')
  })

  it('tells a real day from a malformed or impossible one', () => {
    expect(isIsoDate('2026-02-28')).toBe(true)
    expect(isIsoDate('2026-02-31')).toBe(false)
    expect(isIsoDate('10/03/2026')).toBe(false)
    expect(isIsoDate(undefined)).toBe(false)
  })

  it('counts nights across a month end', () => {
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02')
    expect(nightsBetween('2026-02-27', '2026-03-02')).toBe(3)
    expect(nightsOf('2026-02-27', '2026-03-02')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01'])
    expect(nightsOf('2026-03-02', '2026-03-01')).toEqual([])
  })

  it('formats days for people', () => {
    expect(formatDay('2026-03-10')).toBe('Tue 10 Mar')
    expect(formatRange('2026-03-10', '2026-03-13')).toBe('10 Mar – 13 Mar')
  })
})

describe('money', () => {
  it('drops the cents when there are none', () => {
    expect(formatMoney(28_500)).toBe('$285')
    expect(formatMoney(4_575)).toBe('$45.75')
    expect(formatMoney(123_400)).toBe('$1,234')
  })

  it('pluralises', () => {
    expect(plural(1, 'night')).toBe('1 night')
    expect(plural(3, 'night')).toBe('3 nights')
  })
})
