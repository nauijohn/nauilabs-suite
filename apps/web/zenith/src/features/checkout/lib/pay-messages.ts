import { problemType } from '@nauilabs/contracts/platform/problems'
import { isAxiosError } from 'axios'

import { isUnreachable, problemTypeOf } from '#lib/api-error'

const DECLINES: Record<string, string> = {
  'card-declined': 'The card was declined. Try a different card.',
  'insufficient-funds': 'The card doesn’t have enough funds. Try a different card.',
  'expired-card': 'This card has expired. Try a different card.',
  'not-a-test-card':
    'Zenith is a demo and takes no real payments. Use the test card 4242 4242 4242 4242; no real card is ever charged or stored.',
}

/** True when the hold is gone and there is nothing left to pay for: the page should offer to start again. */
export function holdIsGone(error: unknown): boolean {
  const type = problemTypeOf(error)
  return type === problemType('booking-not-payable') || type === problemType('booking-not-found')
}

/** What to tell someone whose payment didn't go through. */
export function payFailure(error: unknown): string {
  const type = problemTypeOf(error)
  if (type === problemType('payment-declined') && isAxiosError(error)) {
    const reason = (error.response?.data as { reason?: unknown } | undefined)?.reason
    return DECLINES[typeof reason === 'string' ? reason : ''] ?? DECLINES['card-declined']!
  }
  if (holdIsGone(error)) return 'The hold on these nights has ended, so nothing was charged. Go back to the stay to book again.'
  if (isUnreachable(error)) return 'Can’t reach Zenith right now. Nothing was charged. Check your connection and try again.'
  return 'Something went wrong on our side, and nothing was charged. Try again in a moment.'
}

/** "14:07" left on a hold; "0:00" once it has run out. */
export function countdown(holdExpiresAt: string, now: number): { readonly text: string; readonly expired: boolean; readonly urgent: boolean } {
  const seconds = Math.max(0, Math.ceil((Date.parse(holdExpiresAt) - now) / 1000))
  return {
    text: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
    expired: seconds === 0,
    urgent: seconds <= 120,
  }
}
