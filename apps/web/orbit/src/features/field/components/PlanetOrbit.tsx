import { useQuery, useSuspenseQuery } from '@tanstack/react-query'

import { getMyPlanet, getPlanet } from '#services/planets.service'

import { FieldMapView } from './FieldMapView'

/**
 * A planet's map on its profile: the same picture as your Field, from their
 * side. Their satellites circle them and their launches travel away.
 * Nothing is drawn until the planet is known; the profile around it says when
 * it is loading or missing.
 */
export function PlanetOrbit({ handle, onOpenLaunch }: { handle: string; onOpenLaunch: (id: string) => void }) {
  const { data: me } = useSuspenseQuery(getMyPlanet())
  const { data: planet } = useQuery(getPlanet(handle))
  if (!planet) return null
  // Keyed by planet, so going from one profile to another starts its span afresh.
  return <FieldMapView key={planet.userId} planet={planet} mine={planet.userId === me?.userId} onOpenLaunch={onOpenLaunch} />
}
