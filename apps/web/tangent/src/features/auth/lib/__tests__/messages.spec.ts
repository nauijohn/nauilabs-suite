import { problemType } from '@nauilabs/contracts/platform/problems'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'

import { emailError, newPasswordError, signInFailure, signUpFailure, termsError } from '../messages'

function problem(status: number, slug: string, headers: Record<string, string> = {}) {
  const response = {
    status,
    data: { type: problemType(slug), status },
    headers,
    statusText: '',
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

describe('auth field checks (backed by the shared contract schemas)', () => {
  it('email', () => {
    expect(emailError('')).toMatch(/enter your email/i)
    expect(emailError('nope')).toMatch(/doesn’t look like an email/)
    expect(emailError('  a@b.co ')).toBeNull()
  })

  it('new password: 8–128, the backend rule', () => {
    expect(newPasswordError('')).toMatch(/choose/i)
    expect(newPasswordError('1234567')).toMatch(/at least 8/)
    expect(newPasswordError('12345678')).toBeNull()
    expect(newPasswordError('x'.repeat(129))).toMatch(/128/)
  })

  it('terms', () => {
    expect(termsError(false)).toMatch(/tick the box/i)
    expect(termsError(true)).toBeNull()
  })
})

describe('auth failures', () => {
  it('does not say which half of the credentials was wrong', () => {
    expect(signInFailure(problem(401, 'invalid-credentials'))).toMatch(/email and password don’t match/)
  })

  it('puts a taken email next to the email field', () => {
    expect(signUpFailure(problem(409, 'email-taken'))).toEqual({
      target: 'email',
      message: expect.stringMatching(/already uses this email/),
    })
  })

  it('says how long a rate limit lasts', () => {
    expect(signInFailure(problem(429, 'rate-limited', { 'retry-after': '300' }))).toBe(
      'Too many attempts. Try again in 5 minutes.',
    )
  })

  it('says when the API cannot be reached', () => {
    expect(signInFailure(new AxiosError('Network Error'))).toMatch(/can’t reach tangent/i)
  })
})
