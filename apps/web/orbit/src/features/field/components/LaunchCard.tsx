import { Button } from '@nauilabs/ui/components/button'
import { useMutation } from '@tanstack/react-query'

import { Monogram } from '#components/Monogram'
import { relativeTime } from '#lib/relative-time'
import { type Launch, resonate } from '#services/launches.service'

import type { AuthorLabel } from '#lib/author'
import { writeFailure } from '../lib/messages'

/** One launch (launch) in the Field. Actions are words, not a row of icons. */
export function LaunchCard({ launch, author }: { launch: Launch; author: AuthorLabel }) {
  const like = useMutation(resonate())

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
        </div>
        <p className="max-w-[60ch] text-base leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{launch.content}</p>
        <div className="flex flex-wrap items-center gap-1">
          <Button
            variant="ghost"
            className="-mb-2 -ml-2 h-11 gap-2 px-2 font-semibold text-muted-foreground hover:bg-glass-hover hover:text-foreground dark:hover:bg-glass-hover"
            onClick={() => like.mutate(launch.id)}
            disabled={like.isPending}
          >
            Resonate
            <span className="font-mono text-xs tabular-nums" aria-label={`${launch.likes} so far`}>
              {launch.likes}
            </span>
          </Button>
          {like.isError && (
            <span role="alert" className="text-sm text-destructive">
              {writeFailure(like.error)}
            </span>
          )}
        </div>
      </div>
    </article>
  )
}
