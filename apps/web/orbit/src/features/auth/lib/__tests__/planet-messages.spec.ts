import { problemType } from '@nauilabs/contracts/platform/problems'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'

import { bioError, displayNameError, handleError, profileFailure } from '../planet-messages'

function failed(status: number, data: unknown = {}) {
  const response = { status, data, headers: {}, statusText: '', config: { headers: new AxiosHeaders() } } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

describe('planet set-up messages', () => {
  it('checks the handle', () => {
    expect(handleError('')).toBe('Choose a handle.')
    expect(handleError('ab')).toBe('Use 3–20 letters, numbers or underscores.')
    expect(handleError('has space')).toBe('Use 3–20 letters, numbers or underscores.')
    expect(handleError('imani_2')).toBeNull()
  })

  it('checks the display name', () => {
    expect(displayNameError('   ')).toBe('Enter the name people will see.')
    expect(displayNameError('x'.repeat(51))).toBe('Use 50 characters or fewer.')
    expect(displayNameError('Imani')).toBeNull()
  })

  it('checks the bio', () => {
    expect(bioError('x'.repeat(161))).toBe('Use 160 characters or fewer.')
    expect(bioError('')).toBeNull()
  })

  it('puts a taken handle next to the handle field', () => {
    expect(profileFailure(failed(409, { type: problemType('handle-taken') }))).toEqual({
      target: 'handle',
      message: 'That handle is taken. Try another.',
    })
  })

  it('reports anything else on the form', () => {
    expect(profileFailure(new AxiosError('Network Error'))).toEqual({
      target: 'form',
      message: 'Can’t reach Orbit right now. Check your connection and try again.',
    })
  })
})
