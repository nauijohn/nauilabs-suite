import { describe, expect, it } from 'vitest'

import { moonAt, moonlightOver, moonOn } from '../moon'

describe('moon', () => {
  it('is new at the total solar eclipse of 8 April 2024', () => {
    const moon = moonAt(Date.UTC(2024, 3, 8, 18, 21))
    expect(moon.illumination).toBeLessThan(0.01)
    expect(moon.name).toBe('New moon')
  })

  it('is full on 24 April 2024', () => {
    const moon = moonAt(Date.UTC(2024, 3, 23, 23, 49))
    expect(moon.illumination).toBeGreaterThan(0.99)
    expect(moon.name).toBe('Full moon')
  })

  it('waxes between new and full, then wanes', () => {
    expect(moonOn('2024-04-15').name).toBe('First quarter')
    expect(moonOn('2024-04-12').name).toBe('Waxing crescent')
    expect(moonOn('2024-04-28').name).toBe('Waning gibbous')
    expect(moonOn('2024-05-01').name).toBe('Last quarter')
  })

  it('is new again one synodic month on, years from the reference', () => {
    // The annular eclipse of 17 February 2026.
    expect(moonAt(Date.UTC(2026, 1, 17, 12, 1)).illumination).toBeLessThan(0.01)
  })

  it('sums a stay up as dark, mixed or bright', () => {
    expect(moonlightOver(['2024-04-07', '2024-04-08', '2024-04-09']).verdict).toBe('dark')
    expect(moonlightOver(['2024-04-14', '2024-04-15', '2024-04-16']).verdict).toBe('mixed')
    expect(moonlightOver(['2024-04-22', '2024-04-23', '2024-04-24']).verdict).toBe('bright')
    expect(moonlightOver([])).toEqual({ average: 0, verdict: 'dark' })
  })
})
