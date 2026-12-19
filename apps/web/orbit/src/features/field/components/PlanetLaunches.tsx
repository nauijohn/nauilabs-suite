import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'

import { getSession } from '#services/auth.service'
import { getPlanetLaunches } from '#services/launches.service'
import { getMyPlanet } from '#services/planets.service'

import { authorLabel, planetLabel } from '#lib/author'
import { LaunchCard } from './LaunchCard'

/**
 * What one planet has launched, newest first, as Field cards: resonate, echo
 * and open the conversation work as they do in the Field. Shown on profiles.
 */
export function PlanetLaunches({ handle }: { handle: string }) {
  // The _authenticated route has already loaded both, so these don't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const { data: planet } = useSuspenseQuery(getMyPlanet())
  const launches = useQuery(getPlanetLaunches(handle))
  if (!user || !planet) return null
  const you = planetLabel(planet)

  if (launches.isPending)
    return (
      <div className="glass-soft grid gap-3 rounded-xl p-5" aria-hidden="true">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-4 w-full" />
      </div>
    )
  if (launches.isError)
    return (
      <div className="glass-soft grid justify-items-center gap-4 rounded-xl px-6 py-10 text-center text-muted-foreground">
        <p>Their launches didn’t load.</p>
        <Button variant="outline" onClick={() => launches.refetch()}>
          Try again
        </Button>
      </div>
    )
  if (launches.data.length === 0)
    return <p className="glass-soft rounded-xl px-6 py-10 text-center text-muted-foreground">Nothing launched yet.</p>
  return (
    <div className="grid gap-3">
      {launches.data.map((launch) => (
        <LaunchCard key={launch.id} launch={launch} author={authorLabel(launch)} mine={launch.planetId === user.id} you={you} />
      ))}
    </div>
  )
}
