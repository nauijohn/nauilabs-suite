import { AxiosError } from 'axios'
import { describe, expect, it } from 'vitest'

import { draftError, LAUNCH_MAX, writeFailure } from '../messages'

describe('draftError', () => {
  it('asks for words when the draft is empty or only spaces', () => {
    expect(draftError('   ')).toBe('Write something first.')
  })
  it('accepts up to the limit, measured without surrounding spaces', () => {
    expect(draftError(`  ${'a'.repeat(LAUNCH_MAX)}  `)).toBeNull()
  })
  it('says how far over the limit a draft is', () => {
    expect(draftError('a'.repeat(LAUNCH_MAX + 3))).toMatch(/3 over/)
  })
})

describe('writeFailure', () => {
  it('names a lost connection', () => {
    expect(writeFailure(new AxiosError('Network Error'))).toMatch(/can’t reach orbit/i)
  })
  it('falls back to a plain retry message', () => {
    expect(writeFailure(new Error('boom'))).toMatch(/try again/i)
  })
})
