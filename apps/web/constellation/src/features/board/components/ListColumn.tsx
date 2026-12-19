import { CollisionPriority } from '@dnd-kit/abstract'
import { useDroppable } from '@dnd-kit/react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@nauilabs/ui/components/alert-dialog'
import { Button } from '@nauilabs/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@nauilabs/ui/components/dropdown-menu'
import { cn } from '@nauilabs/ui/lib/utils'
import { ArrowLeftIcon, ArrowRightIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { type ReactNode, useState } from 'react'

import type { List } from '#lib/board'

import type { BoardActions } from '../hooks/useLiveBoard'
import { AddInline } from './AddInline'
import { RenameDialog } from './RenameDialog'

/** One list: its title and menu, its cards (passed in), and the form that adds a card. */
export function ListColumn({
  list,
  cardCount,
  first,
  last,
  actions,
  children,
}: {
  list: List
  cardCount: number
  first: boolean
  last: boolean
  actions: BoardActions
  children: ReactNode
}) {
  // The whole column takes a drop, so a card can land in a list with no cards to aim at.
  const { ref, isDropTarget } = useDroppable({ id: list.id, type: 'list', accept: 'card', collisionPriority: CollisionPriority.Low })
  const [renaming, setRenaming] = useState(false)
  const [confirming, setConfirming] = useState(false)

  return (
    <section
      ref={ref}
      aria-label={`${list.title}, ${cardCount} ${cardCount === 1 ? 'card' : 'cards'}`}
      className={cn(
        'flex max-h-full w-72 shrink-0 flex-col rounded-xl border border-border bg-lane transition-colors',
        isDropTarget && 'border-primary/50 bg-accent',
      )}
    >
      <header className="flex items-center gap-1 px-3 pt-2.5 pb-1">
        <h2 className="min-w-0 flex-1 truncate font-sans text-sm font-semibold">{list.title}</h2>
        <span className="font-mono text-xs text-muted-foreground">{cardCount}</span>
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Options for ${list.title}`} />}>
            <MoreHorizontalIcon />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuGroup>
              <DropdownMenuItem onClick={() => setRenaming(true)}>
                <PencilIcon />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem disabled={first} onClick={() => void actions.moveList(list.id, 'left')}>
                <ArrowLeftIcon />
                Move left
              </DropdownMenuItem>
              <DropdownMenuItem disabled={last} onClick={() => void actions.moveList(list.id, 'right')}>
                <ArrowRightIcon />
                Move right
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                variant="destructive"
                onClick={() => (cardCount === 0 ? void actions.removeList(list.id) : setConfirming(true))}
              >
                <Trash2Icon />
                Delete list
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <ul className="flex min-h-10 flex-1 flex-col gap-2 overflow-y-auto px-2 py-1.5">{children}</ul>

      <AddInline
        label="Add a card"
        placeholder="What needs doing?"
        maxLength={200}
        onAdd={(title) => actions.addCard(list.id, title)}
        className="m-2 mt-1"
      />

      {renaming && (
        <RenameDialog
          heading="Rename list"
          label="List name"
          name={list.title}
          maxLength={60}
          onClose={() => setRenaming(false)}
          onRename={(title) => void actions.renameList(list.id, title)}
        />
      )}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{list.title}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Its {cardCount === 1 ? 'card goes' : `${cardCount} cards go`} with it, for everyone on the board. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep list</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setConfirming(false)
                void actions.removeList(list.id)
              }}
            >
              Delete list
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

