import { problemType } from '@nauilabs/contracts/platform/problems'

import { isUnreachable, problemTypeOf } from '#lib/api-error'

/** What to tell someone whose reservation was refused. */
export function reserveFailure(error: unknown): string {
  const type = problemTypeOf(error)
  if (type === problemType('dates-unavailable')) return 'Someone just took one of those nights. Pick different dates.'
  if (type === problemType('invalid-dates')) return 'Those dates can’t be booked. Pick them again from the calendar.'
  if (type === problemType('too-many-guests')) return 'That’s more guests than this stay sleeps.'
  if (type === problemType('stay-not-found')) return 'This stay is no longer listed.'
  if (isUnreachable(error)) return 'Can’t reach Zenith right now. Check your connection and try again.'
  return 'Something went wrong on our side. Try again in a moment.'
}
