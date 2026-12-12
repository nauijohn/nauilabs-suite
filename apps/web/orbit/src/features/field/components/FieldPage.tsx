import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@nauilabs/ui/components/toggle-group'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'

import { getSession } from '#services/auth.service'
import { type FieldWindow, getField } from '#services/launches.service'
import { getMyProfile } from '#services/profiles.service'

import { authorLabel, planetLabel } from '../lib/author'
import { writeFailure } from '../lib/messages'
import { emptyField, nextWiderWindow, parseZoom, ZOOM_LEVELS } from '../lib/zoom'
import { LaunchComposer } from './LaunchComposer'
import { FieldPanel } from './FieldPanel'
import { FieldShell } from './FieldShell'
import { LaunchCard } from './LaunchCard'

/**
 * Field: Orbit's home feed, the pull of the people and conversations around
 * you. It shows one window of time (7 days by default); zooming out is how you
 * see older launches, so there is no endless scroll.
 */
export function FieldPage({ zoom: rawZoom, onZoom }: { zoom: string | undefined; onZoom: (zoom: FieldWindow) => void }) {
  const zoom = parseZoom(rawZoom)
  // The _authenticated route has already loaded both, so these don't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const { data: planet } = useSuspenseQuery(getMyProfile())
  const field = useQuery(getField(zoom))
  if (!user || !planet) return null
  const you = planetLabel(planet)
  const wider = nextWiderWindow(zoom)

  return (
    <FieldShell you={you} panel={<FieldPanel launches={field.data} />}>
      <div className="flex flex-wrap items-end justify-between gap-3 pb-5">
        <h1 id="field-title" className="text-[clamp(2rem,1.6rem+1vw,2.75rem)] font-bold tracking-[-0.045em]">
          Field
        </h1>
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

      <LaunchComposer you={you} />

      <section
        id="field-feed"
        aria-label="Launches"
        aria-busy={field.isPending}
        className="min-h-0 overflow-y-auto overscroll-y-contain px-1 pb-8 focus-visible:outline-offset-[-2px]"
      >
        {field.isPending ? (
          <FeedSkeleton />
        ) : field.isError ? (
          <Alert variant="destructive" className="mt-2">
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
          <div className="grid justify-items-center gap-4 border-t border-border py-10 text-center text-muted-foreground">
            <p>{emptyField(zoom)}</p>
            {wider && (
              <Button variant="outline" onClick={() => onZoom(wider)}>
                Zoom out
              </Button>
            )}
          </div>
        ) : (
          field.data.map((launch) => <LaunchCard key={launch.id} launch={launch} author={authorLabel(launch)} mine={launch.authorId === user.id} />)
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
