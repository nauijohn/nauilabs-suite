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
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@nauilabs/ui/components/dropdown-menu'
import { useIsMobile } from '@nauilabs/ui/hooks/use-mobile'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { EllipsisIcon } from 'lucide-react'
import { useState } from 'react'

import { Monogram } from '#components/Monogram'
import { relativeTime } from '#lib/relative-time'
import { deleteLaunch, type Launch, resonate, unresonate } from '#services/launches.service'

import type { AuthorLabel } from '#lib/author'
import { echoCount } from '../lib/echoes'
import { writeFailure } from '../lib/messages'

/**
 * Where the card is shown:
 * - `field`: in the Field, with "Echo N" opening the conversation.
 * - `thread`: at the top of its own conversation, with the echo count in words.
 * - `echo`: an echo inside a conversation; compact, and it can't be echoed.
 */
export type LaunchCardVariant = 'field' | 'thread' | 'echo'

/**
 * One launch (or echo). Actions are words, not a row of icons. Resonate is a
 * toggle; your own also get Delete, behind a menu and a confirm. In the Field,
 * "Echo" opens the conversation in the side panel, or its page on phones.
 */
export function LaunchCard({
  launch,
  author,
  mine,
  variant = 'field',
  onDeleted,
}: {
  launch: Launch
  author: AuthorLabel
  mine: boolean
  variant?: LaunchCardVariant
  /** Called once a delete succeeds, so a panel or page showing it can close. */
  onDeleted?: () => void
}) {
  const isMobile = useIsMobile()
  const isEcho = variant === 'echo'
  const noun = isEcho ? 'echo' : 'launch'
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
      className={cn(
        'grid scroll-mt-6 grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-xl',
        isEcho ? 'gap-x-3 p-3' : 'glass-soft p-4 transition-colors hover:bg-glass-field sm:p-5',
      )}
    >
      <Monogram size={isEcho ? 'sm' : undefined} initials={author.initials} />
      <div className="grid min-w-0 gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span
            id={`launch-${launch.id}-author`}
            className={cn('font-display font-semibold tracking-[-0.01em]', isEcho ? 'text-base' : 'text-lg')}
          >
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
                aria-label={isEcho ? 'Echo options' : 'Launch options'}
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
        <p
          className={cn(
            'max-w-[60ch] leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]',
            isEcho ? 'text-[0.9375rem]' : 'text-base',
          )}
        >
          {launch.content}
        </p>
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
          {variant === 'field' &&
            (isMobile ? (
              <Link to="/launches/$launchId" params={{ launchId: launch.id }} className={echoLinkClass}>
                Echo
                <EchoNumber count={launch.echoes} />
              </Link>
            ) : (
              <Link to="/" search={(prev) => ({ ...prev, launch: launch.id })} className={echoLinkClass}>
                Echo
                <EchoNumber count={launch.echoes} />
              </Link>
            ))}
          {variant === 'thread' && <span className="ml-2 text-sm text-muted-foreground">{echoCount(launch.echoes)}</span>}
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
            <AlertDialogTitle>Delete this {noun}?</AlertDialogTitle>
            <AlertDialogDescription>
              {isEcho ? 'It disappears from the conversation for everyone.' : 'It disappears from the Field for everyone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(launch, {
                  onSuccess: () => onDeleted?.(),
                  onSettled: () => setConfirming(false),
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  )
}

const echoLinkClass = cn(
  buttonVariants({ variant: 'ghost' }),
  '-mb-2 h-11 gap-2 px-2 font-semibold text-muted-foreground hover:bg-glass-hover hover:text-foreground dark:hover:bg-glass-hover',
)

function EchoNumber({ count }: { count: number }) {
  return (
    <span className="font-mono text-xs tabular-nums" aria-label={`${count} so far`}>
      {count}
    </span>
  )
}
