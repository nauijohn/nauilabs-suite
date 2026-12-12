import { describe, expect, it } from 'vitest'

import { DAY_MS } from '../map'
import { DEFAULT_SPAN, emptySpan, longestSpan, MIN_SPAN, positionOf, scrollSpan, spanAt, spanLabel } from '../span'

const NOW = Date.parse('2026-06-10T12:00:00.000Z')
const daysAgo = (days: number) => new Date(NOW - days * DAY_MS).toISOString()

describe('longestSpan', () => {
  it('is the planet’s whole life: nothing it launched can be older', () => {
    expect(longestSpan(daysAgo(400), NOW)).toBe(400 * DAY_MS)
  })

  it('is never shorter than the default week, so a new planet still has somewhere to scroll', () => {
    expect(longestSpan(daysAgo(2), NOW)).toBe(DEFAULT_SPAN)
  })

  it('falls back to the default for a date it cannot read', () => {
    expect(longestSpan('not a date', NOW)).toBe(DEFAULT_SPAN)
  })
})

describe('scrollSpan', () => {
  const longest = 365 * DAY_MS

  it('scrolling down reaches further back; scrolling up comes closer to now', () => {
    expect(scrollSpan(DEFAULT_SPAN, 100, longest)).toBeGreaterThan(DEFAULT_SPAN)
    expect(scrollSpan(DEFAULT_SPAN, -100, longest)).toBeLessThan(DEFAULT_SPAN)
  })

  it('moves by proportion, so a notch feels the same at a week as at a year', () => {
    const week = scrollSpan(7 * DAY_MS, 100, longest) / (7 * DAY_MS)
    const quarter = scrollSpan(90 * DAY_MS, 100, longest) / (90 * DAY_MS)
    expect(week).toBeCloseTo(quarter, 6)
  })

  it('undoes itself: down then up by the same amount is where it started', () => {
    expect(scrollSpan(scrollSpan(DEFAULT_SPAN, 240, longest), -240, longest)).toBeCloseTo(DEFAULT_SPAN, 3)
  })

  it('stops at a day and at the longest span', () => {
    expect(scrollSpan(MIN_SPAN, -5000, longest)).toBe(MIN_SPAN)
    expect(scrollSpan(longest, 5000, longest)).toBe(longest)
  })

  it('ignores a wheel event with no usable amount', () => {
    expect(scrollSpan(DEFAULT_SPAN, Number.NaN, longest)).toBe(DEFAULT_SPAN)
  })
})

describe('spanAt and positionOf: the slider', () => {
  const longest = 365 * DAY_MS

  it('runs from a day at one end to everything at the other', () => {
    expect(spanAt(0, longest)).toBe(MIN_SPAN)
    expect(spanAt(1, longest)).toBe(longest)
  })

  it('lands exactly on the ends, whatever the planet’s age (powers of floats fall a hair short)', () => {
    for (const awkward of [50409913461, 34560000123, 9876543210, 400 * DAY_MS + 7]) {
      expect(spanAt(1, awkward)).toBe(awkward)
      expect(spanLabel(spanAt(1, awkward), awkward)).toBe('Everything')
      expect(spanAt(0, awkward)).toBe(MIN_SPAN)
    }
  })

  it('gives the short spans room: half way along a year is weeks, not six months', () => {
    expect(spanAt(0.5, longest)).toBeLessThan(30 * DAY_MS)
  })

  it('are each other’s inverse', () => {
    for (const position of [0, 0.25, 0.6, 1]) expect(positionOf(spanAt(position, longest), longest)).toBeCloseTo(position, 6)
  })

  it('clamps a position outside the slider', () => {
    expect(spanAt(-1, longest)).toBe(MIN_SPAN)
    expect(spanAt(2, longest)).toBe(longest)
  })
})

describe('spanLabel', () => {
  const longest = 365 * DAY_MS

  it('says how far back the map looks', () => {
    expect(spanLabel(7 * DAY_MS, longest)).toBe('Last 7 days')
    expect(spanLabel(DAY_MS, longest)).toBe('Last day')
    expect(spanLabel(91 * DAY_MS, longest)).toBe('Last 3 months')
  })

  it('says Everything at the far end', () => {
    expect(spanLabel(longest, longest)).toBe('Everything')
  })
})

describe('emptySpan', () => {
  const longest = 365 * DAY_MS

  it('speaks to you on your own Field', () => {
    expect(emptySpan(7 * DAY_MS, longest, null)).toBe('You haven’t launched anything in the last 7 days.')
    expect(emptySpan(longest, longest, null)).toBe('You haven’t launched anything yet.')
  })

  it('names the planet on someone else’s', () => {
    expect(emptySpan(7 * DAY_MS, longest, 'Ana Reyes')).toBe('Ana Reyes hasn’t launched anything in the last 7 days.')
    expect(emptySpan(longest, longest, 'Ana Reyes')).toBe('Ana Reyes hasn’t launched anything yet.')
  })
})
