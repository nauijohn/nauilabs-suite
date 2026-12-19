import { describe, expect, it } from 'vitest'

import { activeDiscussions, titleOf } from '../discussions'

describe('activeDiscussions', () => {
  const launches = [
    { id: 'a', content: 'quiet', resonances: 0 },
    { id: 'b', content: 'some', resonances: 2 },
    { id: 'c', content: 'most', resonances: 9 },
    { id: 'd', content: 'more', resonances: 5 },
    { id: 'e', content: 'least', resonances: 1 },
  ]
  it('lists the most-resonated launches first, skipping ones with none', () => {
    expect(activeDiscussions(launches).map((d) => d.id)).toEqual(['c', 'd', 'b'])
  })
  it('leaves the feed order alone', () => {
    activeDiscussions(launches)
    expect(launches.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})

describe('titleOf', () => {
  it('keeps short launches whole, on one line', () => {
    expect(titleOf('Morning pages,\n day forty')).toBe('Morning pages, day forty')
  })
  it('cuts long launches at a word boundary', () => {
    const title = titleOf('A good question is a door you didn’t know the room had, and most of my best conversations')
    expect(title.endsWith('…')).toBe(true)
    expect(title.length).toBeLessThanOrEqual(61)
    expect(title).not.toMatch(/\s…$/)
  })
})
