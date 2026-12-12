import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'

import { getSession } from '#services/auth.service'
import { getField } from '#services/launches.service'

import { authorLabel, selfLabel } from '#lib/author'
import { writeFailure } from '../lib/messages'
import { LaunchComposer } from './LaunchComposer'
import { FieldPanel } from './FieldPanel'
import { LaunchCard } from './LaunchCard'

/** Field: Orbit's home feed, the pull of the people and conversations around you. */
export function FieldPage() {
  // The _authenticated route has already loaded the session, so this doesn't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const field = useQuery(getField())
  if (!user) return null
  const you = selfLabel(user.email)

  return (
    <div className="mx-auto grid h-full min-h-0 w-full max-w-[72rem] grid-cols-[minmax(0,46rem)] justify-center gap-x-8 px-4 md:px-8 @[64rem]/page:grid-cols-[minmax(0,46rem)_minmax(15rem,19rem)]">
      <section aria-labelledby="field-title" className="grid min-h-0 min-w-0 grid-rows-[auto_auto_minmax(0,1fr)] pt-5 md:pt-8">
        <header className="grid gap-1 pb-5">
          <p className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">Your orbit</p>
          <h1 id="field-title" className="text-[clamp(2rem,1.6rem+1vw,2.75rem)] leading-none font-bold tracking-[-0.045em]">
            Field
          </h1>
        </header>

        <LaunchComposer you={you} />

        <div
          id="field-feed"
          role="feed"
          aria-label="Launches"
          aria-busy={field.isPending}
          className="-mx-2 grid min-h-0 content-start gap-3 overflow-y-auto overscroll-y-contain mask-t-from-[calc(100%-1.25rem)] px-2 pt-5 pb-8"
        >
          {field.isPending ? (
            <FeedSkeleton />
          ) : field.isError ? (
            <Alert variant="destructive" className="glass-soft border-0">
              <CircleAlertIcon />
              <AlertTitle>The Field didn’t load</AlertTitle>
              <AlertDescription className="grid gap-3">
                {writeFailure(field.error).replace('That didn’t go through.', 'Something went wrong.')}
                <Button variant="outline" className="w-fit" onClick={() => field.refetch()}>
                  Try again
                </Button>
              </AlertDescription>
            </Alert>
          ) : field.data.length === 0 ? (
            <p className="glass-soft rounded-xl px-6 py-12 text-center text-muted-foreground">
              The Field is quiet. Be the first to launch.
            </p>
          ) : (
            field.data.map((launch) => <LaunchCard key={launch.id} launch={launch} author={authorLabel(launch.authorId, user)} />)
          )}
        </div>
      </section>

      <aside
        aria-label="Discussions, activity and communities"
        className="hidden min-h-0 content-start gap-4 overflow-y-auto overscroll-y-contain px-1 pt-8 pb-6 @[64rem]/page:grid"
      >
        <FieldPanel launches={field.data} />
      </aside>
    </div>
  )
}

function FeedSkeleton() {
  return (
    <div className="grid gap-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="glass-soft grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-xl p-5">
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
