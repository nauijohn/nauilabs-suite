import { Badge } from '@nauilabs/ui/components/badge'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { cn } from '@nauilabs/ui/lib/utils'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Monogram } from '#components/Monogram'
import { planetLabel } from '#lib/author'
import { getMyPlanet, getPlanet, type Planet } from '#services/planets.service'

import { orbitCounts } from '../lib/orbit-words'
import { OrbitButton } from './OrbitButton'

/**
 * A planet's profile: who they are, their counts, Orbit / Leave orbit, and
 * (as `children`) what they've launched. The route puts the launches in, so
 * this feature never reaches into the Field's.
 */
export function PlanetProfile({ handle, children }: { handle: string; children: ReactNode }) {
  const { data: me } = useSuspenseQuery(getMyPlanet())
  const planet = useQuery(getPlanet(handle))

  return (
    <div className="mx-auto grid h-full min-h-0 w-full max-w-[46rem] content-start overflow-y-auto overscroll-y-contain px-4 pb-8 md:px-8">
      <nav className="pt-5 pb-4 md:pt-8">
        <Link to="/observe" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-ml-2 w-fit gap-1.5 text-muted-foreground')}>
          <ArrowLeftIcon className="size-4" />
          Observe
        </Link>
      </nav>
      {planet.isPending ? (
        <ProfileSkeleton />
      ) : planet.isError ? (
        <div className="glass-soft grid justify-items-center gap-4 rounded-xl px-6 py-12 text-center text-muted-foreground">
          <p>This profile didn’t load.</p>
          <Button variant="outline" onClick={() => planet.refetch()}>
            Try again
          </Button>
        </div>
      ) : planet.data === null ? (
        <div className="glass-soft grid justify-items-center gap-2 rounded-xl px-6 py-12 text-center">
          <h1 className="font-display text-xl font-semibold">No planet called @{handle.toLowerCase()}</h1>
          <p className="text-muted-foreground">Check the spelling, or search for them in Observe.</p>
        </div>
      ) : (
        <>
          <Header planet={planet.data} isYou={planet.data.userId === me?.userId} />
          <section aria-labelledby="planet-launches" className="grid gap-3 pt-6">
            <h2 id="planet-launches" className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
              Launches
            </h2>
            {children}
          </section>
        </>
      )}
    </div>
  )
}

function Header({ planet, isYou }: { planet: Planet; isYou: boolean }) {
  const label = planetLabel(planet)
  return (
    <header className="glass-soft grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-4 gap-y-3 rounded-xl p-5 sm:p-6">
      <Monogram size="lg" tone={label.tone} initials={label.initials} />
      <div className="grid min-w-0 gap-1">
        <h1 className="truncate text-[clamp(1.5rem,1.3rem+0.8vw,2rem)] leading-tight font-bold tracking-[-0.04em]">{label.name}</h1>
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm text-muted-foreground">{label.handle}</span>
          {planet.orbitsMe && <Badge variant="secondary">Orbits you</Badge>}
        </p>
      </div>
      <div className="col-span-2 flex flex-wrap items-center justify-between gap-3 sm:col-span-1 sm:col-start-2">
        <p className="text-sm text-muted-foreground">{orbitCounts(planet)}</p>
        {isYou ? <span className="font-mono text-xs text-muted-foreground">This is you</span> : <OrbitButton planet={planet} />}
      </div>
      {planet.bio && <p className="col-span-2 text-pretty sm:col-span-1 sm:col-start-2">{planet.bio}</p>}
    </header>
  )
}

function ProfileSkeleton() {
  return (
    <div className="glass-soft flex gap-4 rounded-xl p-6" aria-hidden="true">
      <Skeleton className="size-16 rounded-full" />
      <div className="grid flex-1 gap-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-full" />
      </div>
    </div>
  )
}
