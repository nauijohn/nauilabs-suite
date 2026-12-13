import { describe, expect, it } from 'vitest'

import { initials, listNames, memberBackground, nameFromEmail } from '../members'

describe('members', () => {
  it('initials', () => {
    expect(initials('Imani Okafor')).toBe('IO')
    expect(initials('  kofi ')).toBe('K')
    expect(initials('Ama de la Cruz')).toBe('AC')
    expect(initials('')).toBe('?')
  })

  it('a name from an email', () => {
    expect(nameFromEmail('imani.okafor@example.com')).toBe('Imani Okafor')
    expect(nameFromEmail('kofi+boards@example.com')).toBe('Kofi Boards')
    expect(nameFromEmail('1234@example.com')).toBe('')
  })

  it('colours wrap around', () => {
    expect(memberBackground(0)).toBe('bg-member-0')
    expect(memberBackground(9)).toBe('bg-member-1')
    expect(memberBackground(-1)).toBe('bg-member-7')
  })

  it('lists of names', () => {
    expect(listNames(['Imani'])).toBe('Imani')
    expect(listNames(['Imani', 'Kofi'])).toBe('Imani and Kofi')
    expect(listNames(['Imani', 'Kofi', 'Ama'])).toBe('Imani, Kofi and 1 other')
    expect(listNames(['Imani', 'Kofi', 'Ama', 'Zed'])).toBe('Imani, Kofi and 2 others')
  })
})
