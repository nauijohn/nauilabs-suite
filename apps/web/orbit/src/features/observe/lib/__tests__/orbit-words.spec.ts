import { describe, expect, it } from 'vitest'

import { orbitCounts, orbitLabel } from '../orbit-words'

describe('orbitCounts', () => {
  it('says satellites and orbiting, with one satellite in the singular', () => {
    expect(orbitCounts({ satellites: 12, orbiting: 30 })).toBe('12 satellites · orbiting 30')
    expect(orbitCounts({ satellites: 1, orbiting: 0 })).toBe('1 satellite · orbiting 0')
  })
})

describe('orbitLabel', () => {
  it('names whose orbit the button acts on, starting with the words on screen (for voice control)', () => {
    expect(orbitLabel({ orbitedByMe: false, displayName: 'June Park' })).toEqual({ text: 'Orbit', name: 'Orbit June Park' })
    expect(orbitLabel({ orbitedByMe: true, displayName: 'June Park' })).toEqual({
      text: 'Leave orbit',
      name: 'Leave orbit of June Park',
    })
  })
})
