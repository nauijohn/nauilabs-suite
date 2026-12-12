import { createFileRoute } from '@tanstack/react-router'

import { PlanetLaunches } from '#features/field/components/PlanetLaunches'
import { PlanetProfile } from '#features/observe/components/PlanetProfile'
import { getPlanetLaunches } from '#services/launches.service'
import { getPlanet } from '#services/planets.service'

/** A planet's profile. The profile (Observe) and its launches (Field) are joined here, so neither feature imports the other. */
export const Route = createFileRoute('/_authenticated/planets/$handle')({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(getPlanet(params.handle))
    void context.queryClient.prefetchQuery(getPlanetLaunches(params.handle))
  },
  component: function Page() {
    const { handle } = Route.useParams()
    return (
      <PlanetProfile handle={handle}>
        <PlanetLaunches handle={handle} />
      </PlanetProfile>
    )
  },
})
