import { describe, expect, it } from 'vitest'

import { activeDiscussions, titleOf } from '../discussions'

describe('activeDiscussions', () => {
  const posts = [
    { id: 'a', content: 'quiet', likes: 0 },
    { id: 'b', content: 'some', likes: 2 },
    { id: 'c', content: 'most', likes: 9 },
    { id: 'd', content: 'more', likes: 5 },
    { id: 'e', content: 'least', likes: 1 },
  ]
  it('lists the most-resonated posts first, skipping ones with none', () => {
    expect(activeDiscussions(posts).map((d) => d.id)).toEqual(['c', 'd', 'b'])
  })
  it('leaves the feed order alone', () => {
    activeDiscussions(posts)
    expect(posts.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})

describe('titleOf', () => {
  it('keeps short posts whole, on one line', () => {
    expect(titleOf('Morning pages,\n day forty')).toBe('Morning pages, day forty')
  })
  it('cuts long posts at a word boundary', () => {
    const title = titleOf('A good question is a door you didn’t know the room had, and most of my best conversations')
    expect(title.endsWith('…')).toBe(true)
    expect(title.length).toBeLessThanOrEqual(61)
    expect(title).not.toMatch(/\s…$/)
  })
})
