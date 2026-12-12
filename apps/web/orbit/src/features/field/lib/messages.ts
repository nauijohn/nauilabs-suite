import { isUnreachable, problemTypeOf } from '#lib/api-error'
import { problemType } from '@nauilabs/contracts/platform/problems'

/** Longest post the backend accepts (PostContent in @nauilabs/contracts). */
export const POST_MAX = 280

/** What's wrong with a draft before it is sent, or null when it can go. */
export function draftError(draft: string): string | null {
  const length = draft.trim().length
  if (length === 0) return 'Write something first.'
  if (length > POST_MAX) return `Keep it to ${POST_MAX} characters. You’re ${length - POST_MAX} over.`
  return null
}

/** What to say when sending a signal or resonating fails. */
export function writeFailure(error: unknown): string {
  if (isUnreachable(error)) return 'Can’t reach Orbit right now. Check your connection and try again.'
  if (problemTypeOf(error) === problemType('unauthorized')) return 'Your session ended. Sign in again to send signals.'
  return 'That didn’t go through. Try again in a moment.'
}
