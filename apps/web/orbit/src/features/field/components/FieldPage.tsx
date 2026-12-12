import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@nauilabs/ui/components/toggle-group'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { CircleAlertIcon, ListIcon, OrbitIcon } from 'lucide-react'

import { getSession } from '#services/auth.service'
import { type FieldWindow, getField } from '#services/launches.service'
import { getMyPlanet } from '#services/planets.service'

import { authorLabel, planetLabel } from '#lib/author'
import { writeFailure } from '../lib/messages'
import { emptyField, type FieldView, nextWiderWindow, parseView, parseZoom, ZOOM_LEVELS } from '../lib/zoom'
import { LaunchComposer } from './LaunchComposer'
import { FieldMapView } from './FieldMapView'
import { FieldPanel } from './FieldPanel'
import { LaunchCard } from './LaunchCard'
import { LaunchSheet } from './LaunchSheet'

/**
 * Field: Orbit's home feed, the pull of the people and conversations around
 * you. It shows one window of time (7 days by default); zooming out is how you
 * see older launches, so there is no endless scroll.
 *
 * It has two views. The list is the feed: what the planets you orbit
 * launched. The map (FieldMapView) is your own planet: who orbits you, and
 * your launches travelling away from it. Both share the zoom.
 */
export function FieldPage({
  zoom: rawZoom,
  onZoom,
  view: rawView,
  onView,
  launch,
  onOpenLaunch,
  onCloseLaunch,
}: {
  zoom: string | undefined
  onZoom: (zoom: FieldWindow) => void
  /** `map` shows your planet as a map; anything else is the list. */
  view: string | undefined
  onView: (view: FieldView) => void
  /** The launch whose conversation is open in the side panel, if any. */
  launch: string | undefined
  onOpenLaunch: (id: string) => void
  onCloseLaunch: () => void
}) {
  const zoom = parseZoom(rawZoom)
  const view = parseView(rawView)
  // The _authenticated route has already loaded both, so these don't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const { data: planet } = useSuspenseQuery(getMyPlanet())
  const field = useQuery(getField(zoom))
  if (!user || !planet) return null
  const you = planetLabel(planet)
  const wider = nextWiderWindow(zoom)

  return (
    <div className="mx-auto grid h-full min-h-0 w-full max-w-[72rem] grid-cols-[minmax(0,46rem)] justify-center gap-x-8 px-4 md:px-8 @[64rem]/page:grid-cols-[minmax(0,46rem)_minmax(15rem,19rem)]">
      <section aria-labelledby="field-title" className="grid min-h-0 min-w-0 grid-rows-[auto_auto_minmax(0,1fr)] pt-5 md:pt-8">
        <header className="flex flex-wrap items-end justify-between gap-3 pb-5">
          <div className="grid gap-1">
            <p className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">Your orbit</p>
            <h1 id="field-title" className="text-[clamp(2rem,1.6rem+1vw,2.75rem)] leading-none font-bold tracking-[-0.045em]">
              Field
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ToggleGroup
              aria-label="View"
              variant="outline"
              size="sm"
              spacing={0}
              value={[view]}
              onValueChange={(values) => {
                const next = values[0] as FieldView | undefined
                if (next) onView(next)
              }}
            >
              <ToggleGroupItem value="list" className="gap-1.5 px-3">
                <ListIcon />
                List
              </ToggleGroupItem>
              <ToggleGroupItem value="map" className="gap-1.5 px-3">
                <OrbitIcon />
                Map
              </ToggleGroupItem>
            </ToggleGroup>
            <ToggleGroup
              aria-label="Zoom"
              variant="outline"
              size="sm"
              spacing={0}
              value={[zoom]}
              onValueChange={(values) => {
                const next = values[0] as FieldWindow | undefined
                if (next) onZoom(next)
              }}
            >
              {ZOOM_LEVELS.map((level) => (
                <ToggleGroupItem key={level.window} value={level.window} className="px-3">
                  {level.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
        </header>

        <LaunchComposer you={you} />

        {view === 'map' ? (
          <FieldMapView planet={planet} zoom={zoom} onZoom={onZoom} onOpenLaunch={onOpenLaunch} />
        ) : (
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
              <div className="glass-soft grid justify-items-center gap-4 rounded-xl px-6 py-12 text-center text-muted-foreground">
                <p>{emptyField(zoom)}</p>
                {wider && (
                  <Button variant="outline" onClick={() => onZoom(wider)}>
                    Zoom out
                  </Button>
                )}
              </div>
            ) : (
              field.data.map((launch) => (
                <LaunchCard key={launch.id} launch={launch} author={authorLabel(launch)} mine={launch.planetId === user.id} you={you} />
              ))
            )}
          </div>
        )}
      </section>

      <aside
        aria-label="Discussions, activity and communities"
        className="hidden min-h-0 content-start gap-4 overflow-y-auto overscroll-y-contain px-1 pt-8 pb-6 @[64rem]/page:grid"
      >
        <FieldPanel launches={field.data} onOpenLaunch={view === 'map' ? onOpenLaunch : undefined} />
      </aside>

      <LaunchSheet launchId={launch} onClose={onCloseLaunch} />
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
