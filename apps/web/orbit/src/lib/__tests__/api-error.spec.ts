import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'

import { inHowLong, isUnreachable, problemTypeOf, retryAfterSeconds } from '../api-error'

function failed(status: number, data: unknown = {}, headers: Record<string, string> = {}) {
  const response = { status, data, headers, statusText: '', config: { headers: new AxiosHeaders() } } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

describe('api errors', () => {
  it('reads the problem type', () => {
    expect(problemTypeOf(failed(409, { type: 'https://nauilabs.dev/problems/email-taken' }))).toBe(
      'https://nauilabs.dev/problems/email-taken',
    )
    expect(problemTypeOf(failed(500, 'oops'))).toBeNull()
    expect(problemTypeOf(new Error('x'))).toBeNull()
  })

  it('tells an unreachable API from an error answer', () => {
    expect(isUnreachable(new AxiosError('Network Error'))).toBe(true)
    expect(isUnreachable(failed(500))).toBe(false)
  })

  it('reads Retry-After only on 429', () => {
    expect(retryAfterSeconds(failed(429, {}, { 'retry-after': '120' }))).toBe(120)
    expect(retryAfterSeconds(failed(429))).toBeNull()
    expect(retryAfterSeconds(failed(401, {}, { 'retry-after': '120' }))).toBeNull()
  })

  it('says how long to wait', () => {
    expect(inHowLong(30)).toBe('in 30 seconds')
    expect(inHowLong(60)).toBe('in 1 minute')
    expect(inHowLong(610)).toBe('in 11 minutes')
  })
})
