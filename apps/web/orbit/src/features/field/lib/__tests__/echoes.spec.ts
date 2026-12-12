import { problemType } from '@nauilabs/contracts/platform/problems'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'

import { echoCount, EMPTY_THREAD, threadFailure, viewAllEchoes } from '../echoes'

function failure(status: number, type?: string) {
  const response = { status, data: type ? { type } : {}, headers: {}, statusText: '', config: { headers: new AxiosHeaders() } } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

describe('echoCount', () => {
  it('counts echoes in words', () => {
    expect(echoCount(0)).toBe('No echoes yet')
    expect(echoCount(1)).toBe('1 echo')
    expect(echoCount(12)).toBe('12 echoes')
  })
})

describe('threadFailure', () => {
  it('says a deleted launch is gone', () => {
    expect(threadFailure(failure(404, problemType('launch-not-found')))).toBe('This launch is gone. It may have been deleted.')
  })

  it('says when Orbit is unreachable', () => {
    expect(threadFailure(new AxiosError('Network Error'))).toBe('Can’t reach Orbit right now. Check your connection and try again.')
  })

  it('falls back to a plain retry message', () => {
    expect(threadFailure(failure(500))).toBe('The conversation didn’t load. Try again in a moment.')
  })
})

it('invites the first echo when a thread is empty', () => {
  expect(EMPTY_THREAD).toBe('No echoes yet. Be the first to echo back.')
})

describe('viewAllEchoes', () => {
  it('offers the whole conversation only when the preview is missing some', () => {
    expect(viewAllEchoes(2, 2)).toBeNull()
    expect(viewAllEchoes(1, 0)).toBe('View 1 echo')
    expect(viewAllEchoes(3, 2)).toBe('View all 3 echoes')
    expect(viewAllEchoes(12, 2)).toBe('View all 12 echoes')
  })
})
