import { describe, expect, it } from 'vitest'

import { authorLabel, initialsOf, selfLabel } from '../author'

const me = { id: '3f2b8c1e-0d4a-4b7e-9c21-5a6f7e8d9c0b', email: 'imani.reuben@example.com' }

describe('author labels', () => {
  it('shows your own launches under your email name', () => {
    expect(authorLabel(me.id, me)).toEqual({ name: 'imani.reuben', handle: '@imani.reuben', initials: 'IR' })
  })
  it('shortens someone else’s UUID instead of printing it whole', () => {
    expect(authorLabel('a1b2c3d4-0000-4000-8000-000000000000', me)).toEqual({
      name: 'Orbit member',
      handle: '@a1b2c3d4',
      initials: 'OM',
    })
  })
  it('uses a readable id as both name and handle', () => {
    expect(authorLabel('naui', null)).toEqual({ name: 'naui', handle: '@naui', initials: 'NA' })
  })
  it('takes two initials from a two-part name, else the first two letters', () => {
    expect(initialsOf('june_okafor')).toBe('JO')
    expect(initialsOf('dov')).toBe('DO')
    expect(selfLabel('x@y.co').initials).toBe('X')
  })
})
