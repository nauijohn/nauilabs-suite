import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@nauilabs/ui/components/toggle-group'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { CircleAlertIcon, ClockIcon, FlameIcon, UsersIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { authorLabel, planetLabel } from '#lib/author'
import { getSession } from '#services/auth.service'
import { getField, type Launch } from '#services/launches.service'
import { getMyPlanet } from '#services/planets.service'

import { EXPLORE_TABS, type ExploreTab, parseTab } from '../lib/explore'
import { writeFailure } from '../lib/messages'
import { FieldPanel } from './FieldPanel'
import { LaunchCard } from './LaunchCard'
import { LaunchComposer } from './LaunchComposer'

/** How far back Explore's feeds look. */
const WINDOW = '30d'

const TAB_ICONS: Record<ExploreTab, ReactNode> = {
  trending: <FlameIcon />,
  latest: <ClockIcon />,
  people: <UsersIcon />,
}

/**
 * Explore: what everyone is launching, laid out like a social home feed.
 *
 * The middle column has the composer, the tabs, and the feed. Trending leads
 * with what people are responding to now and numbers it; Latest is newest
 * first. Each launch carries its resonance in a column down its left edge.
 * The side rail (wide screens) has people to orbit and the discussions
 * drawing the most resonance.
 *
 * People is the search for planets (`people`); it and the rail's suggestions
 * (`suggestions`) are put in by the route, so this feature never reaches into
 * Observe's.
 */
export function ExplorePage({
  tab: rawTab,
  onTab,
  people,
  suggestions,
}: {
  tab: string | undefined
  onTab: (tab: ExploreTab) => void
  /** The people search, shown on the People tab. */
  people: ReactNode
  /** People to orbit, for the side rail. */
  suggestions: ReactNode
}) {
  const tab = parseTab(rawTab)
  // The _authenticated route has already loaded both, so these don't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const { data: planet } = useSuspenseQuery(getMyPlanet())
  // People asks for no launches; the rail's discussions then come from whichever feed was last seen, or wait.
  const feed = useQuery({ ...getField(WINDOW, tab === 'people' ? 'trending' : tab), enabled: tab !== 'people' })
  if (!user || !planet) return null
  const you = planetLabel(planet)

  return (
    <div className="grid h-full min-h-0 w-full grid-cols-[minmax(0,1fr)] gap-x-8 px-4 @[64rem]/page:grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)]">
      <section aria-labelledby="explore-title" className="mx-auto grid min-h-0 w-full max-w-[46rem] min-w-0 grid-rows-[auto_auto_auto_minmax(0,1fr)] pt-5 md:pt-8">
        <header className="grid gap-1 pb-5">
          <p className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">Everyone’s orbit</p>
          <h1 id="explore-title" className="text-[clamp(2rem,1.6rem+1vw,2.75rem)] leading-none font-bold tracking-[-0.045em]">
            Explore
          </h1>
        </header>

        <LaunchComposer you={you} wide />

        <ToggleGroup
          aria-label="Show"
          variant="outline"
          size="sm"
          spacing={0}
          className="mt-4 justify-self-start"
          value={[tab]}
          onValueChange={(values) => {
            const next = values[0] as ExploreTab | undefined
            if (next) onTab(next)
          }}
        >
          {EXPLORE_TABS.map((entry) => (
            <ToggleGroupItem key={entry.tab} value={entry.tab} className="gap-1.5 px-3">
              {TAB_ICONS[entry.tab]}
              {entry.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        {tab === 'people' ? (
          <div className="grid min-h-0 pt-3">{people}</div>
        ) : (
          <div className="-mx-2 grid min-h-0 content-start gap-3 overflow-y-auto overscroll-y-contain mask-t-from-[calc(100%-1.25rem)] px-2 pt-3 pb-8">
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
              <Feed launches={feed.data} ranked={tab === 'trending'} userId={user.id} you={you} />
            )}
          </div>
        )}
      </section>

      <aside
        aria-label="People and discussions"
        className="hidden min-h-0 content-start gap-4 overflow-y-auto overscroll-y-contain px-1 pt-8 pb-6 @[64rem]/page:grid"
      >
        {tab !== 'people' && suggestions}
        <FieldPanel launches={feed.data} />
      </aside>
    </div>
  )
}

/** The launches themselves: the only things inside the feed, each knowing its place in it. */
function Feed({
  launches,
  ranked,
  userId,
  you,
}: {
  launches: ReadonlyArray<Launch>
  ranked: boolean
  userId: string
  you: ReturnType<typeof planetLabel>
}) {
  return (
    <div role="feed" aria-label={ranked ? 'Trending launches' : 'Latest launches'} className="grid gap-3">
      {launches.map((launch, index) => (
        <LaunchCard
          key={launch.id}
          variant="feed"
          launch={launch}
          author={authorLabel(launch)}
          mine={launch.planetId === userId}
          you={you}
          rank={ranked ? index + 1 : undefined}
          place={{ position: index + 1, of: launches.length }}
        />
      ))}
    </div>
  )
}

function FeedSkeleton() {
  return (
    <div className="grid gap-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="glass-soft grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-xl p-5">
          <Skeleton className="h-14 w-9 rounded-md" />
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
