import { Link } from '@tanstack/react-router'

import { Monogram } from '#components/Monogram'
import type { Planet } from '#services/planets.service'

import { planetLabel } from '#lib/author'

/** What the map shows when you point at a satellite: who that planet is, and a way to it. */
export function SatelliteCard({ planet }: { planet: Planet }) {
  const label = planetLabel(planet)
  return (
    <div role="group" aria-label={label.name} className="grid gap-2.5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5">
        <Monogram initials={label.initials} tone={label.tone} size="sm" />
        <div className="grid min-w-0">
          <span data-name="" className="truncate font-semibold">
            {label.name}
          </span>
          <span className="truncate font-mono text-xs text-muted-foreground">{label.handle}</span>
        </div>
      </div>
      {planet.bio && <p className="line-clamp-3 text-sm wrap-anywhere text-muted-foreground">{planet.bio}</p>}
      <p className="font-mono text-xs text-muted-foreground">
        {planet.satellites} {planet.satellites === 1 ? 'satellite' : 'satellites'} · orbiting {planet.orbiting}
        {planet.orbitsMe && <span className="text-bronze"> · Orbits you</span>}
      </p>
      <Link
        to="/planets/$handle"
        params={{ handle: planet.handle }}
        className="w-fit text-sm font-medium underline underline-offset-3 hover:text-bronze"
      >
        Open planet
      </Link>
    </div>
  )
}
