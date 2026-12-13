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
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@nauilabs/ui/components/dropdown-menu'
import { Field, FieldDescription, FieldLabel } from '@nauilabs/ui/components/field'
import { Input } from '@nauilabs/ui/components/input'
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@nauilabs/ui/components/popover'
import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon, CheckIcon, CopyIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon, UserPlusIcon } from 'lucide-react'
import { useState } from 'react'

import type { Board } from '#lib/board'
import type { Store } from '#lib/store'

import type { BoardActions } from '../hooks/useLiveBoard'
import type { LiveStatus } from '../lib/live'
import type { Presence } from '../lib/presence'
import { PresenceBar } from './PresenceBar'
import { RenameDialog } from './RenameDialog'

/** The bar above a board: its name, who is here, the invite link, and the owner's options. */
export function BoardHeader({
  board,
  presence,
  status,
  actions,
  onDeleted,
}: {
  board: Board
  presence: Store<Presence>
  status: LiveStatus
  actions: BoardActions
  onDeleted: () => void
}) {
  const owner = board.members.some((member) => member.userId === board.you && member.owner)
  const [renaming, setRenaming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-2.5 sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <Link to="/" aria-label="Your boards" className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}>
          <ArrowLeftIcon />
        </Link>
        <h1 className="truncate text-xl">{board.name}</h1>
        {owner && (
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label="Board options" />}>
              <MoreHorizontalIcon />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-44">
              <DropdownMenuGroup>
                <DropdownMenuItem onClick={() => setRenaming(true)}>
                  <PencilIcon />
                  Rename board
                </DropdownMenuItem>
                <DropdownMenuItem variant="destructive" onClick={() => setDeleting(true)}>
                  <Trash2Icon />
                  Delete board
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>

      <div className="flex items-center gap-3">
        <PresenceBar presence={presence} status={status} you={board.you} />
        <InvitePopover inviteCode={board.inviteCode} members={board.members.length} />
      </div>

      {renaming && (
        <RenameDialog
          heading="Rename board"
          label="Board name"
          name={board.name}
          maxLength={60}
          onClose={() => setRenaming(false)}
          onRename={(name) => void actions.renameBoard(name)}
        />
      )}

      <AlertDialog open={deleting} onOpenChange={setDeleting}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{board.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The board and everything on it are deleted for all {board.members.length} of its members. This can’t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep board</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                setDeleting(false)
                void actions.removeBoard().then((gone) => gone && onDeleted())
              }}
            >
              Delete board
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** The invite link, to copy. Anyone signed in who opens it can join the board. */
function InvitePopover({ inviteCode, members }: { inviteCode: string; members: number }) {
  const link = `${window.location.origin}/join/${inviteCode}`
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // No clipboard access (an insecure page, or permission refused): the field is selectable.
      setCopied(false)
    }
  }

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" size="sm" />}>
        <UserPlusIcon />
        Invite
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <PopoverHeader>
          <PopoverTitle>Invite people to this board</PopoverTitle>
          <PopoverDescription>
            {members === 1 ? 'Only you are on it so far.' : `${members} people are on it.`} Anyone with this link can join and edit.
          </PopoverDescription>
        </PopoverHeader>
        <Field>
          <FieldLabel htmlFor="invite-link" className="sr-only">
            Invite link
          </FieldLabel>
          <div className="flex gap-2">
            <Input id="invite-link" readOnly value={link} className="h-9 font-mono text-xs" onFocus={(event) => event.target.select()} />
            <Button size="sm" className="h-9" onClick={() => void copy()}>
              {copied ? <CheckIcon /> : <CopyIcon />}
              {copied ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <FieldDescription>To try it alone, open the link in a private window with a second account.</FieldDescription>
        </Field>
      </PopoverContent>
    </Popover>
  )
}
