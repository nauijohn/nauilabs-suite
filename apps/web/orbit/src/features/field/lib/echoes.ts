import { problemType } from '@nauilabs/contracts/platform/problems'

import { isUnreachable, problemTypeOf } from '#lib/api-error'

/** Shown in a thread with no echoes yet. */
export const EMPTY_THREAD = 'No echoes yet. Be the first to echo back.'

/** A launch's echo count in words, for the top of its thread. */
export function echoCount(count: number): string {
  if (count === 0) return 'No echoes yet'
  return count === 1 ? '1 echo' : `${count} echoes`
}

/** What to say when a thread (the launch or its echoes) doesn't load. */
export function threadFailure(error: unknown): string {
  if (problemTypeOf(error) === problemType('launch-not-found')) return 'This launch is gone. It may have been deleted.'
  if (isUnreachable(error)) return 'Can’t reach Orbit right now. Check your connection and try again.'
  return 'The conversation didn’t load. Try again in a moment.'
}

/** The link under a launch's preview, or null when the preview already shows every echo. */
export function viewAllEchoes(count: number, shown: number): string | null {
  if (count <= shown) return null
  return count === 1 ? 'View 1 echo' : `View all ${count} echoes`
}
