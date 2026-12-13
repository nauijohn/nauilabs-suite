import { describe, expect, it } from 'vitest'

import { ago, plural } from '../words'

describe('words', () => {
  it('plurals', () => {
    expect(plural(1, 'card')).toBe('1 card')
    expect(plural(0, 'card')).toBe('0 cards')
    expect(plural(4, 'person', 'people')).toBe('4 people')
  })

  it('how long ago', () => {
    const now = Date.parse('2026-01-02T12:00:00Z')
    expect(ago('2026-01-02T11:59:30Z', now)).toBe('just now')
    expect(ago('2026-01-02T11:55:00Z', now)).toBe('5 minutes ago')
    expect(ago('2026-01-02T09:00:00Z', now)).toBe('3 hours ago')
    expect(ago('2025-12-30T12:00:00Z', now)).toBe('3 days ago')
    expect(ago('2026-01-03T12:00:00Z', now)).toBe('just now')
  })
})
