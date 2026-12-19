import type { Person } from '@nauilabs/contracts/constellation/boards/live'
import { cn } from '@nauilabs/ui/lib/utils'
import { useSortable } from '@dnd-kit/react/sortable'
import { AlignLeftIcon } from 'lucide-react'

import { MemberDot } from '#components/MemberDot'
import type { Card } from '#lib/board'
import { listNames, memberRing } from '#lib/members'

/** Spelled out so Tailwind sees them: the colour a card flashes when that person changes it. */
const ARRIVES = [
  '[--arrive:var(--member-0)]',
  '[--arrive:var(--member-1)]',
  '[--arrive:var(--member-2)]',
  '[--arrive:var(--member-3)]',
  '[--arrive:var(--member-4)]',
  '[--arrive:var(--member-5)]',
  '[--arrive:var(--member-6)]',
  '[--arrive:var(--member-7)]',
]

/**
 * One card in a list. It is a button (press to open) that can also be picked
 * up: with the pointer, or with the keyboard (Space, arrows, Space). When
 * someone else is holding it, it wears their colour.
 */
export function CardTile({
  card,
  listId,
  index,
  holders,
  arrivedFrom,
  onOpen,
}: {
  card: Card
  /** The list it is shown under; during a drag this can be ahead of `card.listId`. */
  listId: string
  index: number
  /** The other people dragging or editing this card right now. */
  holders: ReadonlyArray<Person>
  /** The colour of whoever just changed it, or undefined. */
  arrivedFrom: number | undefined
  onOpen: (cardId: string) => void
}) {
  // The list item is what gets moved (the library reorders the items themselves while dragging);
  // the button inside it is what is grabbed, so the keyboard can pick a card up from where focus is.
  const { ref, handleRef, isDragSource } = useSortable({ id: card.id, index, group: listId, type: 'card', accept: 'card' })
  const held = holders[0]

  return (
    <li ref={ref}>
      <button
        ref={handleRef}
        type="button"
        onClick={() => onOpen(card.id)}
        className={cn(
          'flex w-full cursor-grab touch-manipulation flex-col gap-1.5 rounded-lg border border-border bg-card px-3 py-2.5 text-left text-sm shadow-xs outline-none',
          'hover:border-border-strong focus-visible:ring-3 focus-visible:ring-ring/50',
          isDragSource && 'cursor-grabbing opacity-60 shadow-lg',
          held && cn('ring-2', memberRing(held.colour)),
          arrivedFrom !== undefined && !held && cn('motion-safe:animate-arrive', ARRIVES[arrivedFrom % ARRIVES.length]),
        )}
      >
        <span className="break-words">{card.title}</span>
        {(card.description !== '' || held) && (
          <span className="flex items-center justify-between gap-2 text-muted-foreground">
            {card.description !== '' ? (
              <span className="flex items-center gap-1 text-xs">
                <AlignLeftIcon className="size-3.5" aria-hidden="true" />
                <span className="sr-only">Has notes</span>
              </span>
            ) : (
              <span />
            )}
            {held && (
              <span className="flex items-center gap-1 text-xs">
                <span className="sr-only">Being handled by {listNames(holders.map((person) => person.name))}</span>
                <MemberDot name={held.name} colour={held.colour} className="size-5 text-[0.5625rem]" />
              </span>
            )}
          </span>
        )}
      </button>
    </li>
  )
}
