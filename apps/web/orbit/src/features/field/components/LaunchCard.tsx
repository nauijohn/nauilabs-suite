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
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@nauilabs/ui/components/dropdown-menu'
import { useMutation } from '@tanstack/react-query'
import { EllipsisIcon } from 'lucide-react'
import { useState } from 'react'

import { Monogram } from '#components/Monogram'
import { relativeTime } from '#lib/relative-time'
import { deleteLaunch, type Launch, resonate, unresonate } from '#services/launches.service'

import type { AuthorLabel } from '#lib/author'
import { writeFailure } from '../lib/messages'

/**
 * One launch in the Field. Actions are words, not a row of icons. Resonate is
 * a toggle; your own launches also get Delete, behind a menu and a confirm.
 */
export function LaunchCard({ launch, author, mine }: { launch: Launch; author: AuthorLabel; mine: boolean }) {
  const like = useMutation(resonate())
  const unlike = useMutation(unresonate())
  const remove = useMutation(deleteLaunch())
  const [confirming, setConfirming] = useState(false)
  const toggling = like.isPending || unlike.isPending
  const failed = like.error ?? unlike.error ?? remove.error

  return (
    <article
      id={`launch-${launch.id}`}
      aria-labelledby={`launch-${launch.id}-author`}
      className="glass-soft grid scroll-mt-6 grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-xl p-4 transition-colors hover:bg-glass-field sm:p-5"
    >
      <Monogram initials={author.initials} />
      <div className="grid min-w-0 gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span id={`launch-${launch.id}-author`} className="font-display text-lg font-semibold tracking-[-0.01em]">
            {author.name}
          </span>
          <span className="font-mono text-xs text-muted-foreground">{author.handle}</span>
          <span aria-hidden="true" className="text-muted-foreground">
            ·
          </span>
          <time dateTime={launch.createdAt} className="text-xs text-muted-foreground">
            {relativeTime(launch.createdAt)}
          </time>
          {mine && (
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label="Launch options"
                className="ml-auto inline-flex size-9 items-center justify-center self-center rounded-md text-muted-foreground hover:bg-glass-hover hover:text-foreground"
              >
                <EllipsisIcon className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onClick={() => setConfirming(true)}>
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        <p className="max-w-[60ch] text-base leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{launch.content}</p>
        <div className="flex flex-wrap items-center gap-1">
          <Button
            variant="ghost"
            aria-pressed={launch.resonatedByMe}
            className="-mb-2 -ml-2 h-11 gap-2 px-2 font-semibold text-muted-foreground hover:bg-glass-hover hover:text-foreground aria-pressed:text-accent-foreground dark:hover:bg-glass-hover"
            onClick={() => (launch.resonatedByMe ? unlike : like).mutate(launch.id)}
            disabled={toggling}
          >
            {launch.resonatedByMe ? 'Resonating' : 'Resonate'}
            <span className="font-mono text-xs tabular-nums" aria-label={`${launch.resonances} so far`}>
              {launch.resonances}
            </span>
          </Button>
          {failed && (
            <span role="alert" className="text-sm text-destructive">
              {writeFailure(failed)}
            </span>
          )}
        </div>
      </div>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this launch?</AlertDialogTitle>
            <AlertDialogDescription>It disappears from the Field for everyone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => remove.mutate(launch.id, { onSettled: () => setConfirming(false) })}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  )
}
