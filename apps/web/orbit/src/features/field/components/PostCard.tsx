import { Button } from '@nauilabs/ui/components/button'
import { useMutation } from '@tanstack/react-query'

import { Monogram } from '#components/Monogram'
import { relativeTime } from '#lib/relative-time'
import { type FieldPost, resonate } from '#services/posts.service'

import type { AuthorLabel } from '../lib/author'
import { writeFailure } from '../lib/messages'

/** One launch (post) in the Field. Actions are words, not a row of icons. */
export function PostCard({ post, author }: { post: FieldPost; author: AuthorLabel }) {
  const like = useMutation(resonate())

  return (
    <article
      id={`post-${post.id}`}
      aria-labelledby={`post-${post.id}-author`}
      className="grid scroll-mt-2 grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 border-t border-border py-5"
    >
      <Monogram initials={author.initials} />
      <div className="grid min-w-0 gap-3">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span id={`post-${post.id}-author`} className="font-display text-lg font-semibold tracking-[-0.01em]">
            {author.name}
          </span>
          <span className="font-mono text-xs text-muted-foreground">{author.handle}</span>
          <span aria-hidden="true" className="text-muted-foreground">
            ·
          </span>
          <time dateTime={post.createdAt} className="text-xs text-muted-foreground">
            {relativeTime(post.createdAt)}
          </time>
        </div>
        <p className="max-w-[60ch] text-base leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]">{post.content}</p>
        <div className="flex flex-wrap items-center gap-1">
          <Button
            variant="ghost"
            className="-ml-2 h-11 gap-2 px-2 font-semibold text-muted-foreground hover:text-foreground"
            onClick={() => like.mutate(post.id)}
            disabled={like.isPending}
          >
            Resonate
            <span className="font-mono text-xs tabular-nums" aria-label={`${post.likes} so far`}>
              {post.likes}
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
