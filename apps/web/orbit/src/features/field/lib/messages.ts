import { isUnreachable, problemTypeOf } from '#lib/api-error'
import { problemType } from '@nauilabs/contracts/platform/problems'

/** Longest launch the backend accepts (PostContent in @nauilabs/contracts). */
export const LAUNCH_MAX = 280

/** What's wrong with a draft before it is sent, or null when it can go. */
export function draftError(draft: string): string | null {
  const length = draft.trim().length
  if (length === 0) return 'Write something first.'
  if (length > LAUNCH_MAX) return `Keep it to ${LAUNCH_MAX} characters. You’re ${length - LAUNCH_MAX} over.`
  return null
}

/** What to say when launching or resonating fails. */
export function writeFailure(error: unknown): string {
  if (isUnreachable(error)) return 'Can’t reach Orbit right now. Check your connection and try again.'
  if (problemTypeOf(error) === problemType('unauthorized')) return 'Your session ended. Sign in again to launch.'
  return 'That didn’t go through. Try again in a moment.'
}
