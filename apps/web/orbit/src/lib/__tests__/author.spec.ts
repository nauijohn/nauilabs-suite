import { describe, expect, it } from 'vitest'

import { authorLabel, initialsOf } from '../author'

const launch = (handle: string, displayName: string) => ({ planet: { handle, displayName } })

describe('author labels', () => {
  it("uses the author's display name and @handle", () => {
    expect(authorLabel(launch('imani', 'Imani Okafor'))).toEqual({
      name: 'Imani Okafor',
      handle: '@imani',
      initials: 'IO',
    })
  })
  it('takes two initials from a two-part name, else the first two letters', () => {
    expect(initialsOf('june_okafor')).toBe('JO')
    expect(initialsOf('dov')).toBe('DO')
  })
})
