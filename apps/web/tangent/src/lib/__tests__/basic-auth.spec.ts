import { describe, expect, it } from 'vitest'

import { basicAuthHeader } from '../basic-auth'

const decode = (header: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(header.replace(/^Basic /, '')), (c) => c.charCodeAt(0)))

describe('basicAuthHeader', () => {
  it('encodes user:password', () => {
    expect(basicAuthHeader('a@b.co', 'hunter22')).toBe(`Basic ${btoa('a@b.co:hunter22')}`)
  })

  it('keeps colons in the password (only the first colon separates)', () => {
    expect(decode(basicAuthHeader('a@b.co', 'pa:ss:word'))).toBe('a@b.co:pa:ss:word')
  })

  it('round-trips non-ASCII as UTF-8 (btoa alone would throw)', () => {
    expect(decode(basicAuthHeader('zoë@b.co', 'pässwörd🔑'))).toBe('zoë@b.co:pässwörd🔑')
  })
})
