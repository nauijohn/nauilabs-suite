import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'

import { getSession } from '#services/auth.service'
import { getFeed } from '#services/posts.service'

import { authorLabel, selfLabel } from '../lib/author'
import { writeFailure } from '../lib/messages'
import { Composer } from './Composer'
import { FieldPanel } from './FieldPanel'
import { FieldShell } from './FieldShell'
import { PostCard } from './PostCard'

/** Field: Orbit's home feed, the pull of the people and conversations around you. */
export function FieldPage() {
  // The _authenticated route has already loaded the session, so this doesn't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const feed = useQuery(getFeed())
  if (!user) return null
  const you = { ...selfLabel(user.email), email: user.email }

  return (
    <FieldShell you={you} panel={<FieldPanel posts={feed.data} />}>
      <div className="pb-5">
        <h1 id="field-title" className="text-[clamp(2rem,1.6rem+1vw,2.75rem)] font-bold tracking-[-0.045em]">
          Field
        </h1>
      </div>

      <Composer you={you} />

      <section
        id="field-feed"
        aria-label="Launches"
        aria-busy={feed.isPending}
        className="min-h-0 overflow-y-auto overscroll-y-contain px-1 pb-8 focus-visible:outline-offset-[-2px]"
      >
        {feed.isPending ? (
          <FeedSkeleton />
        ) : feed.isError ? (
          <Alert variant="destructive" className="mt-2">
            <CircleAlertIcon />
            <AlertTitle>The Field didn’t load</AlertTitle>
            <AlertDescription className="grid gap-3">
              {writeFailure(feed.error).replace('That didn’t go through.', 'Something went wrong.')}
              <Button variant="outline" className="w-fit" onClick={() => feed.refetch()}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : feed.data.length === 0 ? (
          <p className="border-t border-border py-10 text-center text-muted-foreground">
            The Field is quiet. Be the first to launch.
          </p>
        ) : (
          feed.data.map((post) => <PostCard key={post.id} post={post} author={authorLabel(post.authorId, user)} />)
        )}
      </section>
    </FieldShell>
  )
}

function FeedSkeleton() {
  return (
    <div className="grid" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 border-t border-border py-5">
          <Skeleton className="size-10 rounded-full" />
          <div className="grid gap-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
