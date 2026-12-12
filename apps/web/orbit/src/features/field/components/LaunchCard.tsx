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
import { buttonVariants } from '@nauilabs/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@nauilabs/ui/components/dropdown-menu'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { EllipsisIcon, MessageCircleIcon } from 'lucide-react'
import { useState } from 'react'

import { Facepile } from '#components/Facepile'
import { Monogram } from '#components/Monogram'
import { relativeTime } from '#lib/relative-time'
import { deleteLaunch, type Launch } from '#services/launches.service'

import type { AuthorLabel } from '#lib/author'
import { echoCount } from '../lib/echoes'
import { writeFailure } from '../lib/messages'
import { EchoComposer } from './EchoComposer'
import { EchoPreview } from './EchoPreview'
import { ResonateButton } from './ResonateButton'
import { ThreadLink } from './ThreadLink'

/**
 * Where the card is shown:
 * - `field`: in a list of launches, with "Echo N" opening the conversation.
 * - `feed`: the same, in Explore's feed: resonance moves to a column of its own
 *   down the card's left edge, with the launch's rank above it when it has one.
 * - `thread`: at the top of its own conversation, with the echo count in words.
 * - `echo`: an echo inside a conversation; compact, and it can't be echoed.
 */
export type LaunchCardVariant = 'field' | 'feed' | 'thread' | 'echo'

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
  you,
  rank,
  place,
}: {
  launch: Launch
  author: AuthorLabel
  mine: boolean
  variant?: LaunchCardVariant
  /** Called once a delete succeeds, so a panel or page showing it can close. */
  onDeleted?: () => void
  /** You, for the monogram beside the inline echo box (Field only). */
  you?: AuthorLabel
  /** Its place in a ranked feed, from 1. Shown above the resonance column (`feed` only). */
  rank?: number
  /** Where it sits in a feed and how long the feed is, for screen readers. */
  place?: { readonly position: number; readonly of: number }
}) {
  const isEcho = variant === 'echo'
  const isFeed = variant === 'feed'
  /** In a list of launches (not a conversation): it links to its conversation and previews its echoes. */
  const listed = variant === 'field' || isFeed
  const noun = isEcho ? 'echo' : 'launch'
  const remove = useMutation(deleteLaunch())
  const [confirming, setConfirming] = useState(false)
  const [resonateError, setResonateError] = useState<Error | null>(null)
  const failed = resonateError ?? remove.error

  return (
    <article
      id={`launch-${launch.id}`}
      aria-labelledby={`launch-${launch.id}-author`}
      aria-posinset={place?.position}
      aria-setsize={place?.of}
      className={cn(
        'grid scroll-mt-6 grid-cols-[auto_minmax(0,1fr)] rounded-xl',
        isEcho
          ? 'gap-x-3 gap-y-3 p-3'
          : isFeed
            ? 'glass-soft overflow-hidden transition-colors hover:bg-glass-field'
            : 'glass-soft gap-x-4 gap-y-3 p-4 transition-colors hover:bg-glass-field sm:p-5',
      )}
    >
      {isFeed ? (
        <div data-resonance-rail="" className="flex flex-col items-center gap-1 border-r border-glass-line bg-glass-panel px-1 py-3 sm:px-1.5">
          {rank !== undefined && (
            <span data-rank="" aria-label={`Number ${rank} trending`} className="font-mono text-xs text-bronze tabular-nums">
              {rank}
            </span>
          )}
          <ResonateButton launch={launch} layout="rail" onOutcome={setResonateError} />
        </div>
      ) : (
        <Monogram size={isEcho ? 'sm' : undefined} tone={author.tone} initials={author.initials} />
      )}
      <div className={cn('grid min-w-0 gap-3', isFeed && 'p-4 sm:p-5')}>
        <div className={cn('flex flex-wrap gap-x-2 gap-y-0.5', isFeed ? 'items-center' : 'items-baseline')}>
          {isFeed && <Monogram size="sm" tone={author.tone} initials={author.initials} />}
          <span
            id={`launch-${launch.id}-author`}
            className={cn('font-display font-semibold tracking-[-0.01em]', isEcho ? 'text-base' : 'text-lg')}
          >
            <Link to="/planets/$handle" params={{ handle: launch.planet.handle }} className="hover:underline focus-visible:underline">
              {author.name}
            </Link>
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
          {!isFeed && (
            <ResonateButton
              launch={launch}
              subject={isEcho ? `${author.name}’s echo` : undefined}
              onOutcome={setResonateError}
            />
          )}
          {listed && (
            <ThreadLink launchId={launch.id} className={cn(echoLinkClass, isFeed && '-ml-2')}>
              <MessageCircleIcon aria-hidden="true" className="size-5" />
              <span className="sr-only">Echo, </span>
              {/* "0 Echo" reads oddly: with none yet, the feed shows the word alone. */}
              <span className={cn(isFeed && launch.echoes === 0 && 'sr-only')}>{launch.echoes}</span>
              <span className="sr-only"> so far</span>
              {isFeed && <span aria-hidden="true">{launch.echoes === 0 ? 'Echo' : launch.echoes === 1 ? 'echo' : 'echoes'}</span>}
            </ThreadLink>
          )}
          {variant === 'thread' && <span className="ml-2 text-sm text-muted-foreground">{echoCount(launch.echoes)}</span>}
          {listed && (
            <span className="ml-auto">
              <Facepile planets={launch.echoers} total={launch.echoerCount} />
            </span>
          )}
          {failed && (
            <span role="alert" className="basis-full text-sm text-destructive">
              {writeFailure(failed)}
            </span>
          )}
        </div>
        {/* In the feed a launch nobody has echoed stays short: its Echo link opens the conversation. */}
        {listed && (!isFeed || launch.echoes > 0) && (
          <div className="-mx-1 grid gap-4 rounded-xl bg-glass-panel p-3 ring-1 ring-glass-line sm:p-4">
            <EchoPreview launch={launch} label={author.name} />
            <EchoComposer launchId={launch.id} variant="inline" you={you} label={author.name} />
          </div>
        )}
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
  'h-11 gap-1.5 px-2.5 font-mono text-sm text-muted-foreground tabular-nums hover:bg-glass-hover hover:text-foreground dark:hover:bg-glass-hover',
)
