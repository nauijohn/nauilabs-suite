import { describe, expect, it } from 'vitest'

import { authorLabel, echoedBy, initialsOf, planetLabel, PLANET_TONES, toneOf } from '../author'

const launch = (handle: string, displayName: string) => ({ planet: { handle, displayName } })

describe('author labels', () => {
  it("uses the author's display name and @handle", () => {
    expect(authorLabel(launch('imani', 'Imani Okafor'))).toEqual({
      name: 'Imani Okafor',
      handle: '@imani',
      initials: 'IO',
      tone: toneOf('imani'),
    })
  })
  it('takes two initials from a two-part name, else the first two letters', () => {
    expect(initialsOf('june_okafor')).toBe('JO')
    expect(initialsOf('dov')).toBe('DO')
  })
})

describe('toneOf', () => {
  it('gives a planet the same colour every time, from the palette', () => {
    expect(toneOf('imani')).toBe(toneOf('imani'))
    for (const handle of ['imani', 'june', 'theo', 'mara', 'ravi', 'a', 'zz_top']) {
      expect(toneOf(handle)).toBeGreaterThanOrEqual(0)
      expect(toneOf(handle)).toBeLessThan(PLANET_TONES)
    }
  })

  it('spreads planets across the palette', () => {
    const handles = Array.from({ length: 60 }, (_, i) => `planet${i}`)
    expect(new Set(handles.map(toneOf)).size).toBe(PLANET_TONES)
  })

  it('is part of every planet label', () => {
    expect(planetLabel({ handle: 'june', displayName: 'June Park' })).toMatchObject({ initials: 'JP', tone: toneOf('june') })
  })
})

describe('echoedBy', () => {
  it('names who joined in, for screen readers', () => {
    expect(echoedBy([], 0)).toBe('')
    expect(echoedBy(['June Park'], 1)).toBe('Echoed by June Park')
    expect(echoedBy(['June Park', 'Theo Grant'], 2)).toBe('Echoed by June Park and Theo Grant')
    expect(echoedBy(['June Park', 'Theo Grant', 'Mara Lee'], 3)).toBe('Echoed by June Park, Theo Grant and Mara Lee')
    expect(echoedBy(['June Park', 'Theo Grant', 'Mara Lee'], 4)).toBe('Echoed by June Park, Theo Grant, Mara Lee and 1 other')
    expect(echoedBy(['June Park', 'Theo Grant', 'Mara Lee'], 7)).toBe('Echoed by June Park, Theo Grant, Mara Lee and 4 others')
  })
})
