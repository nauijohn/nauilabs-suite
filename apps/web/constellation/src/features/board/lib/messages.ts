import { Card } from '@nauilabs/contracts/constellation/boards/responses'
import { problemType } from '@nauilabs/contracts/platform/problems'
import { isAxiosError } from 'axios'
import { Option, Schema } from 'effect'

import { isUnreachable, problemTypeOf } from '#lib/api-error'

const LIMITS: Record<string, string> = {
  lists: 'This board has as many lists as it can hold.',
  cards: 'This board has as many cards as it can hold. Delete some to add more.',
  members: 'This board has as many people as it can hold.',
}

/** What to tell someone when a change to the board didn't go through. */
export function changeFailure(error: unknown): string {
  if (isUnreachable(error)) return 'That change didn’t reach the server. Check your connection; the board is showing what was saved.'
  switch (problemTypeOf(error)) {
    case problemType('board-full'): {
      const limit = isAxiosError(error) ? (error.response?.data as { limit?: string } | undefined)?.limit : undefined
      return LIMITS[limit ?? ''] ?? 'This board is full.'
    }
    case problemType('card-not-found'):
      return 'That card was deleted by someone else.'
    case problemType('list-not-found'):
      return 'That list was deleted by someone else.'
    case problemType('board-not-found'):
      return 'This board is no longer available to you.'
    case problemType('not-board-owner'):
      return 'Only the board’s owner can do that.'
    default:
      return 'That change wasn’t saved. The board is showing what was saved.'
  }
}

const decodeConflict = Schema.decodeUnknownOption(Schema.Struct({ card: Card }))

/** The card as someone else left it, when an edit was refused because they saved first. Null for any other failure. */
export function conflictingCard(error: unknown): Card | null {
  if (problemTypeOf(error) !== problemType('card-changed') || !isAxiosError(error)) return null
  return Option.getOrNull(Option.map(decodeConflict(error.response?.data), (body) => body.card))
}
