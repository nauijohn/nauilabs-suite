import { buttonVariants } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { cn } from '@nauilabs/ui/lib/utils'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { Monogram } from '#components/Monogram'
import { planetLabel } from '#lib/author'
import { getMyPlanet, searchPlanets } from '#services/planets.service'

import { OrbitButton } from './OrbitButton'

/** How many suggestions the rail shows. */
const SHOWN = 5

/**
 * People to orbit, for Explore's side rail: the newest planets you don't orbit
 * yet, each with Orbit. It is the people search with an empty box, so it shares
 * that search's cache. Once you orbit someone they stay in the list, now
 * saying "Leave orbit", until the list is next loaded.
 */
export function PeopleToOrbit() {
  const { data: me } = useSuspenseQuery(getMyPlanet())
  const newest = useQuery(searchPlanets(''))
  // Decided from what the server last sent, so pressing Orbit doesn't make the row jump away under the pointer.
  const suggested = (newest.data ?? []).filter((planet) => planet.userId !== me?.userId).slice(0, 40)
  const fresh = suggested.filter((planet) => !planet.orbitedByMe).slice(0, SHOWN)

  return (
    <section aria-labelledby="rail-people" className="glass-soft grid gap-2 rounded-xl p-4">
      <h2 id="rail-people" className="text-base tracking-[-0.01em]">
        People to orbit
      </h2>
      {newest.isPending ? (
        <div className="grid gap-3 py-1" aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="h-4 w-28" />
            </div>
          ))}
        </div>
      ) : newest.isError ? (
        <p className="text-sm text-muted-foreground">Suggestions didn’t load.</p>
      ) : fresh.length === 0 ? (
        <p className="text-sm text-muted-foreground">You orbit everyone here so far.</p>
      ) : (
        <ul className="grid divide-y divide-glass-line">
          {fresh.map((planet) => {
            const label = planetLabel(planet)
            return (
              <li key={planet.userId} className="flex min-h-14 items-center gap-3 py-2">
                <Monogram size="sm" tone={label.tone} initials={label.initials} />
                <div className="grid min-w-0 flex-1">
                  <Link
                    to="/planets/$handle"
                    params={{ handle: planet.handle }}
                    className="truncate text-sm leading-snug font-semibold hover:underline focus-visible:underline"
                  >
                    {label.name}
                  </Link>
                  <span className="truncate font-mono text-xs text-muted-foreground">
                    {planet.orbitsMe ? <span className="text-bronze">Orbits you</span> : label.handle}
                  </span>
                </div>
                <OrbitButton planet={planet} />
              </li>
            )
          })}
        </ul>
      )}
      <Link to="/explore" search={{ tab: 'people' }} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-mx-2 justify-start text-muted-foreground')}>
        See everyone
      </Link>
    </section>
  )
}
