import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@nauilabs/ui/components/dialog'
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@nauilabs/ui/components/field'
import { Input } from '@nauilabs/ui/components/input'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CircleAlertIcon, LayoutGridIcon, PlusIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { PageMessage } from '#components/PageMessage'
import { isUnreachable } from '#lib/api-error'
import { nameFromEmail } from '#lib/members'
import { getSession } from '#services/auth.service'
import { type BoardSummary, createBoard, getBoards } from '#services/boards.service'

import { ago, plural } from '../lib/words'

/** Your boards, and the way to start a new one. */
export function BoardsPage({ onOpen }: { onOpen: (boardId: string) => void }) {
  const boards = useQuery(getBoards())
  const [creating, setCreating] = useState(false)
  // Read once: "changed 5 minutes ago" is as of when the page was opened.
  const [now] = useState(() => Date.now())

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl">Your boards</h1>
            <p className="text-muted-foreground">Open one, and everyone else on it sees what you do as you do it.</p>
          </div>
          <Button onClick={() => setCreating(true)}>
            <PlusIcon />
            New board
          </Button>
        </div>

        {boards.isPending ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading your boards">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : boards.isError ? (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>Your boards didn’t load</AlertTitle>
            <AlertDescription>Check your connection and refresh the page.</AlertDescription>
          </Alert>
        ) : boards.data.length === 0 ? (
          <PageMessage icon={<LayoutGridIcon />} title="No boards yet" action={<Button onClick={() => setCreating(true)}>Make your first board</Button>}>
            A board starts with three lists: To do, Doing and Done. Invite people with its link.
          </PageMessage>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {boards.data.map((board) => (
              <BoardCard key={board.id} board={board} now={now} />
            ))}
          </ul>
        )}
      </div>

      {creating && <NewBoardDialog onClose={() => setCreating(false)} onCreated={onOpen} />}
    </div>
  )
}

function BoardCard({ board, now }: { board: BoardSummary; now: number }) {
  return (
    <li>
      <Link
        to="/boards/$boardId"
        params={{ boardId: board.id }}
        className="flex h-full flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs outline-none transition-colors hover:border-border-strong focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <h2 className="truncate text-lg">{board.name}</h2>
        <p className="mt-auto text-sm text-muted-foreground">
          {plural(board.cards, 'card')} · {plural(board.members, 'person', 'people')}
          {board.owner ? '' : ' · shared with you'}
        </p>
        <p className="text-xs text-muted-foreground">Changed {ago(board.updatedAt, now)}</p>
      </Link>
    </li>
  )
}

function NewBoardDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (boardId: string) => void }) {
  const session = useQuery(getSession())
  const create = useMutation(createBoard())
  const [name, setName] = useState('')
  const [displayName, setDisplayName] = useState(() => nameFromEmail(session.data?.email ?? ''))
  const ready = name.trim() !== '' && displayName.trim() !== ''

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    if (!ready || create.isPending) return
    create.mutate({ name: name.trim(), displayName: displayName.trim() }, { onSuccess: (board) => onCreated(board.id) })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={onSubmit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>New board</DialogTitle>
            <DialogDescription>You can invite people once it exists.</DialogDescription>
          </DialogHeader>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="new-board-name">Board name</FieldLabel>
              <Input
                id="new-board-name"
                className="h-10"
                maxLength={60}
                placeholder="Launch plan"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="new-board-you">Your name on this board</FieldLabel>
              <Input
                id="new-board-you"
                className="h-10"
                maxLength={30}
                autoComplete="nickname"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
              />
              <FieldDescription>What the others will see beside your pointer. Your email is never shown.</FieldDescription>
            </Field>
          </FieldGroup>
          {create.isError && (
            <Alert variant="destructive">
              <CircleAlertIcon />
              <AlertDescription>
                {isUnreachable(create.error) ? 'Can’t reach Constellation. Check your connection and try again.' : 'The board wasn’t created. Try again.'}
              </AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button type="submit" disabled={!ready || create.isPending}>
              {create.isPending && <Spinner />}
              {create.isPending ? 'Creating…' : 'Create board'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
