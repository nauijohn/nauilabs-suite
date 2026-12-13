import { problemType } from '@nauilabs/contracts/platform/problems'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it } from 'vitest'

import { cardErrors, formatCardNumber, formatExpiry, parseExpiry, sandboxForm, toCard } from '../card'
import { countdown, holdIsGone, payFailure } from '../pay-messages'

function problem(status: number, slug: string, extra: Record<string, unknown> = {}) {
  const response = {
    status,
    data: { type: problemType(slug), status, ...extra },
    headers: {},
    statusText: '',
    config: { headers: new AxiosHeaders() },
  } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

const now = new Date('2026-03-10T00:00:00Z')
const good = { name: 'Imani Okafor', number: '4242 4242 4242 4242', expiry: '12/30', cvc: '123' }

describe('the card form', () => {
  it('groups the number in fours and drops anything that isn’t a digit', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242')
    expect(formatCardNumber('4242-42a')).toBe('4242 42')
  })

  it('adds the slash to the expiry as it is typed', () => {
    expect(formatExpiry('1')).toBe('1')
    expect(formatExpiry('123')).toBe('12/3')
    expect(formatExpiry('12/30')).toBe('12/30')
  })

  it('reads an expiry as a month and a four-digit year', () => {
    expect(parseExpiry('12/30')).toEqual({ expMonth: 12, expYear: 2030 })
    expect(parseExpiry('13/30')).toBeNull()
    expect(parseExpiry('1230')).toBeNull()
  })

  it('accepts a complete form', () => {
    expect(cardErrors(good, now)).toEqual({})
    expect(toCard(good)).toEqual({ name: 'Imani Okafor', number: '4242424242424242', expMonth: 12, expYear: 2030, cvc: '123' })
  })

  it('says what is missing', () => {
    expect(cardErrors({ name: ' ', number: '', expiry: '', cvc: '' }, now)).toEqual({
      name: expect.stringMatching(/name on the card/),
      number: expect.stringMatching(/card number/),
      expiry: expect.stringMatching(/expiry/),
      cvc: expect.stringMatching(/security code/),
    })
  })

  it('catches a short number, a bad expiry and a card that has run out', () => {
    expect(cardErrors({ ...good, number: '4242' }, now).number).toMatch(/too short/)
    expect(cardErrors({ ...good, expiry: '14/30' }, now).expiry).toMatch(/12\/30/)
    expect(cardErrors({ ...good, expiry: '02/26' }, now).expiry).toMatch(/expired/)
    expect(cardErrors({ ...good, expiry: '03/26' }, now).expiry).toBeUndefined()
  })

  it('fills in a sandbox card that passes its own checks', () => {
    const form = sandboxForm('4000000000000002', '', now)
    expect(form).toEqual({ name: 'Test Guest', number: '4000 0000 0000 0002', expiry: '12/31', cvc: '123' })
    expect(cardErrors(form, now)).toEqual({})
  })
})

describe('payment messages', () => {
  it('explains each decline', () => {
    expect(payFailure(problem(402, 'payment-declined', { reason: 'insufficient-funds' }))).toMatch(/enough funds/)
    expect(payFailure(problem(402, 'payment-declined', { reason: 'not-a-test-card' }))).toMatch(/4242 4242 4242 4242/)
    expect(payFailure(problem(402, 'payment-declined', { reason: 'something-new' }))).toMatch(/declined/)
  })

  it('says nothing was charged when the hold is gone or the request failed', () => {
    const gone = problem(409, 'booking-not-payable', { state: 'expired' })
    expect(holdIsGone(gone)).toBe(true)
    expect(payFailure(gone)).toMatch(/nothing was charged/)
    expect(payFailure(new AxiosError('Network Error'))).toMatch(/Nothing was charged/)
    expect(holdIsGone(problem(402, 'payment-declined'))).toBe(false)
  })

  it('counts a hold down to zero', () => {
    const until = '2026-03-10T00:15:00.000Z'
    expect(countdown(until, Date.parse('2026-03-10T00:00:53Z'))).toEqual({ text: '14:07', expired: false, urgent: false })
    expect(countdown(until, Date.parse('2026-03-10T00:13:30Z'))).toEqual({ text: '1:30', expired: false, urgent: true })
    expect(countdown(until, Date.parse('2026-03-10T00:20:00Z'))).toEqual({ text: '0:00', expired: true, urgent: true })
  })
})
