import { describe, expect, it } from 'vitest'

import { parseBrowseSearch, parseStaySearch } from '../search'

describe('choices carried in the URL', () => {
  it('keeps a well-formed pair of dates and a guest count', () => {
    expect(parseStaySearch({ checkIn: '2026-03-10', checkOut: '2026-03-13', guests: 2 })).toEqual({
      checkIn: '2026-03-10',
      checkOut: '2026-03-13',
      guests: 2,
    })
    expect(parseStaySearch({ guests: '3' }).guests).toBe(3)
  })

  it('drops half a range, a backwards range and impossible dates', () => {
    const none = { checkIn: undefined, checkOut: undefined, guests: undefined }
    expect(parseStaySearch({ checkIn: '2026-03-10' })).toEqual(none)
    expect(parseStaySearch({ checkIn: '2026-03-13', checkOut: '2026-03-10' })).toEqual(none)
    expect(parseStaySearch({ checkIn: '2026-02-30', checkOut: '2026-03-02' })).toEqual(none)
  })

  it('drops a guest count that makes no sense', () => {
    for (const guests of [0, 17, 1.5, 'many', null]) expect(parseStaySearch({ guests }).guests).toBeUndefined()
  })

  it('trims the search words and treats blank as none', () => {
    expect(parseBrowseSearch({ q: '  tekapo ' }).q).toBe('tekapo')
    expect(parseBrowseSearch({ q: '   ' }).q).toBeUndefined()
    expect(parseBrowseSearch({ q: 42 }).q).toBeUndefined()
  })
})
