import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { ToggleGroup, ToggleGroupItem } from '@nauilabs/ui/components/toggle-group'
import { cn } from '@nauilabs/ui/lib/utils'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon, ListIcon, OrbitIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Monogram } from '#components/Monogram'
import { planetLabel } from '#lib/author'
import { getMyPlanet, getPlanet, type Planet } from '#services/planets.service'

import { orbitCounts } from '../lib/orbit-words'
import { OrbitButton } from './OrbitButton'

/** The two ways to look at a planet: its orbit as a map, or its launches as a list. */
export type ProfileView = 'orbit' | 'launches'

/** The view from a URL search param; anything but `launches` is the orbit. */
export const parseProfileView = (value: unknown): ProfileView => (value === 'launches' ? 'launches' : 'orbit')

/**
 * A planet's profile: who they are, their counts, Orbit / Leave orbit, and
 * then either their orbit (`orbit`: the map of who circles them and what they
 * launched) or their launches as a list (`children`). The route puts both in,
 * so this feature never reaches into the Field's.
 *
 * The orbit fills what is left of the screen and the page stays put, because
 * the wheel over a map belongs to time. The list scrolls like any page.
 */
export function PlanetProfile({
  handle,
  view,
  onView,
  orbit,
  children,
}: {
  handle: string
  view: ProfileView
  onView: (view: ProfileView) => void
  /** The planet's map. */
  orbit: ReactNode
  /** The planet's launches, as a list. */
  children: ReactNode
}) {
  const { data: me } = useSuspenseQuery(getMyPlanet())
  const planet = useQuery(getPlanet(handle))

  return (
    <div
      className={cn(
        'mx-auto grid h-full min-h-0 w-full max-w-[46rem] px-4 md:px-8',
        view === 'orbit' && planet.data ? 'grid-rows-[auto_auto_auto_minmax(0,1fr)]' : 'content-start overflow-y-auto overscroll-y-contain pb-8',
      )}
    >
      <nav className="pt-5 pb-4 md:pt-8">
        <Link to="/explore" search={{ tab: 'people' }} className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-ml-2 w-fit gap-1.5 text-muted-foreground')}>
          <ArrowLeftIcon className="size-4" />
          People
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
          <p className="text-muted-foreground">Check the spelling, or search for them in Explore.</p>
        </div>
      ) : (
        <>
          <Header planet={planet.data} isYou={planet.data.userId === me?.userId} />
          <ToggleGroup
            aria-label="View"
            variant="outline"
            size="sm"
            spacing={0}
            className="mt-5 justify-self-start"
            value={[view]}
            onValueChange={(values) => {
              const next = values[0] as ProfileView | undefined
              if (next) onView(next)
            }}
          >
            <ToggleGroupItem value="orbit" className="gap-1.5 px-3">
              <OrbitIcon />
              Orbit
            </ToggleGroupItem>
            <ToggleGroupItem value="launches" className="gap-1.5 px-3">
              <ListIcon />
              Launches
            </ToggleGroupItem>
          </ToggleGroup>
          {view === 'orbit' ? (
            orbit
          ) : (
            <section aria-label="Launches" className="grid gap-3 pt-4">
              {children}
            </section>
          )}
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
          {planet.orbitsMe && <span className="font-mono text-xs text-bronze">Orbits you</span>}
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
