import { Alert, AlertDescription } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'

import { authorLabel, planetLabel } from '#lib/author'
import { getSession } from '#services/auth.service'
import { getEchoes, getLaunch } from '#services/launches.service'
import { getMyPlanet } from '#services/planets.service'

import { EMPTY_THREAD, threadFailure } from '../lib/echoes'
import { EchoComposer } from './EchoComposer'
import { LaunchCard } from './LaunchCard'

/**
 * One conversation: the launch, its echoes oldest first, and the box to echo
 * back. Shared by the side panel and the launch's own page, so they can't
 * drift apart. Ripples will sit under each echo here.
 */
export function EchoThread({ launchId, onLaunchDeleted }: { launchId: string; onLaunchDeleted: () => void }) {
  // The _authenticated route has already loaded both, so these don't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const { data: planet } = useSuspenseQuery(getMyPlanet())
  const launch = useQuery(getLaunch(launchId))
  const echoes = useQuery(getEchoes(launchId))
  if (!user || !planet) return null

  const failed = launch.error ?? echoes.error
  if (failed) {
    return (
      <Alert variant="destructive" className="glass-soft border-0">
        <CircleAlertIcon />
        <AlertDescription className="grid gap-3">
          {threadFailure(failed)}
          <Button
            variant="outline"
            className="w-fit"
            onClick={() => {
              void launch.refetch()
              void echoes.refetch()
            }}
          >
            Try again
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <div className="grid content-start gap-4">
      {launch.data ? (
        <LaunchCard
          launch={launch.data}
          author={authorLabel(launch.data)}
          mine={launch.data.planetId === user.id}
          variant="thread"
          onDeleted={onLaunchDeleted}
        />
      ) : (
        <Skeleton className="h-32 w-full rounded-xl" />
      )}

      <section aria-label="Echoes" aria-busy={echoes.isPending} className="grid gap-1">
        {echoes.isPending ? (
          <div className="grid gap-3 px-3" aria-hidden="true">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        ) : echoes.data?.length === 0 ? (
          <p className="px-3 py-4 text-sm text-muted-foreground">{EMPTY_THREAD}</p>
        ) : (
          echoes.data?.map((echo) => (
            <LaunchCard key={echo.id} launch={echo} author={authorLabel(echo)} mine={echo.planetId === user.id} variant="echo" />
          ))
        )}
      </section>

      {launch.data && <EchoComposer launchId={launchId} you={planetLabel(planet)} />}
    </div>
  )
}
