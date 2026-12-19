import { createFileRoute } from '@tanstack/react-router'

import { PlanetLaunches } from '#features/field/components/PlanetLaunches'
import { PlanetOrbit } from '#features/field/components/PlanetOrbit'
import { parseProfileView, PlanetProfile } from '#features/observe/components/PlanetProfile'
import { getPlanetLaunches } from '#services/launches.service'
import { getPlanet, getSatellites } from '#services/planets.service'

/**
 * A planet's profile. It opens on the planet's orbit (its map); `?view=launches`
 * lists what it launched. The profile (Observe) and the map and launches
 * (Field) are joined here, so neither feature imports the other.
 */
export const Route = createFileRoute('/_authenticated/planets/$handle')({
  validateSearch: (search: Record<string, unknown>): { view?: 'launches' } => ({
    view: search.view === 'launches' ? 'launches' : undefined,
  }),
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(getPlanet(params.handle))
    void context.queryClient.prefetchQuery(getPlanetLaunches(params.handle))
    void context.queryClient.prefetchQuery(getSatellites(params.handle))
  },
  component: function Page() {
    const { handle } = Route.useParams()
    const { view } = Route.useSearch()
    const navigate = Route.useNavigate()
    return (
      <PlanetProfile
        handle={handle}
        view={parseProfileView(view)}
        onView={(next) => navigate({ search: { view: next === 'launches' ? 'launches' : undefined }, replace: true })}
        orbit={<PlanetOrbit handle={handle} onOpenLaunch={(id) => navigate({ to: '/launches/$launchId', params: { launchId: id } })} />}
      >
        <PlanetLaunches handle={handle} />
      </PlanetProfile>
    )
  },
})
