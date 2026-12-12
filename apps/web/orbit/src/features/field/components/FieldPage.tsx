import { buttonVariants } from '@nauilabs/ui/components/button'
import { cn } from '@nauilabs/ui/lib/utils'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'

import { planetLabel } from '#lib/author'
import { getSession } from '#services/auth.service'
import { getField } from '#services/launches.service'
import { getMyPlanet } from '#services/planets.service'

import { FieldMapView } from './FieldMapView'
import { FieldPanel } from './FieldPanel'
import { LaunchComposer } from './LaunchComposer'
import { LaunchSheet } from './LaunchSheet'

/**
 * Field: your own planet. Who orbits you, and your launches travelling away
 * from it; scrolling over the map reaches further back in time. You launch
 * from here. What everyone else is launching is on Explore.
 */
export function FieldPage({
  launch,
  onOpenLaunch,
  onCloseLaunch,
}: {
  /** The launch whose conversation is open in the side panel, if any. */
  launch: string | undefined
  onOpenLaunch: (id: string) => void
  onCloseLaunch: () => void
}) {
  // The _authenticated route has already loaded both, so these don't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const { data: planet } = useSuspenseQuery(getMyPlanet())
  // For the side panel: what is drawing resonance around you this week.
  const around = useQuery(getField('7d'))
  if (!user || !planet) return null
  const you = planetLabel(planet)

  return (
    <div className="grid h-full min-h-0 w-full grid-cols-[minmax(0,1fr)] gap-x-8 px-4 @[64rem]/page:grid-cols-[minmax(0,1fr)_minmax(15rem,19rem)]">
      <section aria-labelledby="field-title" className="mx-auto grid min-h-0 w-full max-w-[46rem] min-w-0 grid-rows-[auto_auto_minmax(0,1fr)] pt-5 md:pt-8">
        <header className="flex flex-wrap items-end justify-between gap-3 pb-5">
          <div className="grid gap-1">
            <p className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">Your orbit</p>
            <h1 id="field-title" className="text-[clamp(2rem,1.6rem+1vw,2.75rem)] leading-none font-bold tracking-[-0.045em]">
              Field
            </h1>
          </div>
          <Link to="/planets/$handle" params={{ handle: planet.handle }} search={{ view: 'launches' }} className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}>
            Your launches
          </Link>
        </header>

        <LaunchComposer you={you} />

        <FieldMapView planet={planet} mine onOpenLaunch={onOpenLaunch} />
      </section>

      <aside
        aria-label="Discussions, activity and communities"
        className="hidden min-h-0 content-start gap-4 overflow-y-auto overscroll-y-contain px-1 pt-8 pb-6 @[64rem]/page:grid"
      >
        <FieldPanel launches={around.data} onOpenLaunch={onOpenLaunch} />
      </aside>

      <LaunchSheet launchId={launch} onClose={onCloseLaunch} />
    </div>
  )
}
