import { describe, expect, it } from 'vitest'

import { relativeTime } from '../relative-time'

const now = Date.parse('2026-12-12T12:00:00.000Z')

describe('relativeTime', () => {
  it('reads as now under a minute, and for clock skew into the future', () => {
    expect(relativeTime('2026-12-12T11:59:30.000Z', now)).toBe('now')
    expect(relativeTime('2026-12-12T12:00:10.000Z', now)).toBe('now')
  })
  it('counts minutes, hours and days', () => {
    expect(relativeTime('2026-12-12T11:55:00.000Z', now)).toBe('5m')
    expect(relativeTime('2026-12-12T10:00:00.000Z', now)).toBe('2h')
    expect(relativeTime('2026-12-09T12:00:00.000Z', now)).toBe('3d')
  })
  it('falls back to a short date after a week, with the year only when it differs', () => {
    expect(relativeTime('2026-11-20T12:00:00.000Z', now)).toBe('Nov 20')
    expect(relativeTime('2025-11-20T12:00:00.000Z', now)).toBe('Nov 20, 2025')
  })
  it('returns nothing for a timestamp it cannot read', () => {
    expect(relativeTime('not a date', now)).toBe('')
  })
})
