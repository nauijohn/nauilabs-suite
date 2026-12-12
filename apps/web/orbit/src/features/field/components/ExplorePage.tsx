import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@nauilabs/ui/components/toggle-group'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { authorLabel, planetLabel } from '#lib/author'
import { getSession } from '#services/auth.service'
import { type FeedSort, getField } from '#services/launches.service'
import { getMyPlanet } from '#services/planets.service'

import { EXPLORE_TABS, type ExploreTab, parseTab } from '../lib/explore'
import { writeFailure } from '../lib/messages'
import { LaunchCard } from './LaunchCard'

/** How far back Explore's feeds look. */
const WINDOW = '30d'

/**
 * Explore: what everyone is launching. Trending leads with what people are
 * responding to now, Latest is newest first, and People is the search for
 * planets to orbit (`people`, which the route puts in, so this feature never
 * reaches into Observe's).
 */
export function ExplorePage({
  tab: rawTab,
  onTab,
  people,
}: {
  tab: string | undefined
  onTab: (tab: ExploreTab) => void
  /** The people search, shown on the People tab. */
  people: ReactNode
}) {
  const tab = parseTab(rawTab)

  return (
    <div className="mx-auto grid h-full min-h-0 w-full max-w-[46rem] grid-rows-[auto_minmax(0,1fr)] px-4 md:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3 pt-5 pb-5 md:pt-8">
        <div className="grid gap-1">
          <p className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">Everyone’s orbit</p>
          <h1 className="text-[clamp(2rem,1.6rem+1vw,2.75rem)] leading-none font-bold tracking-[-0.045em]">Explore</h1>
        </div>
        <ToggleGroup
          aria-label="Show"
          variant="outline"
          size="sm"
          spacing={0}
          value={[tab]}
          onValueChange={(values) => {
            const next = values[0] as ExploreTab | undefined
            if (next) onTab(next)
          }}
        >
          {EXPLORE_TABS.map((entry) => (
            <ToggleGroupItem key={entry.tab} value={entry.tab} className="px-3">
              {entry.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </header>

      {tab === 'people' ? people : <Feed key={tab} sort={tab} />}
    </div>
  )
}

function Feed({ sort }: { sort: FeedSort }) {
  // The _authenticated route has already loaded both, so these don't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const { data: planet } = useSuspenseQuery(getMyPlanet())
  const feed = useQuery(getField(WINDOW, sort))
  if (!user || !planet) return null
  const you = planetLabel(planet)

  return (
    <div
      role="feed"
      aria-label={sort === 'trending' ? 'Trending launches' : 'Latest launches'}
      aria-busy={feed.isPending}
      className="-mx-2 grid min-h-0 content-start gap-3 overflow-y-auto overscroll-y-contain mask-t-from-[calc(100%-1.25rem)] px-2 pt-2 pb-8"
    >
      {feed.isPending ? (
        <FeedSkeleton />
      ) : feed.isError ? (
        <Alert variant="destructive" className="glass-soft border-0">
          <CircleAlertIcon />
          <AlertTitle>Explore didn’t load</AlertTitle>
          <AlertDescription className="grid gap-3">
            {writeFailure(feed.error).replace('That didn’t go through.', 'Something went wrong.')}
            <Button variant="outline" className="w-fit" onClick={() => feed.refetch()}>
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      ) : feed.data.length === 0 ? (
        <p className="glass-soft rounded-xl px-6 py-12 text-center text-muted-foreground">Nothing launched in the last 30 days. Be the first.</p>
      ) : (
        feed.data.map((launch) => (
          <LaunchCard key={launch.id} launch={launch} author={authorLabel(launch)} mine={launch.planetId === user.id} you={you} />
        ))
      )}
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
