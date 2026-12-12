import { Badge } from '@nauilabs/ui/components/badge'
import { Link } from '@tanstack/react-router'

import { Monogram } from '#components/Monogram'
import { planetLabel } from '#lib/author'
import type { Planet } from '#services/planets.service'

import { OrbitButton } from './OrbitButton'

/** One planet in Observe's results: who they are, whether they orbit you, and Orbit. */
export function PlanetRow({ planet, isYou }: { planet: Planet; isYou: boolean }) {
  const label = planetLabel(planet)
  return (
    <li className="glass-soft flex items-center gap-3 rounded-xl p-3 transition-colors hover:bg-glass-field sm:gap-4 sm:p-4">
      <Monogram tone={label.tone} initials={label.initials} />
      <div className="grid min-w-0 flex-1 gap-0.5">
        <Link
          to="/planets/$handle"
          params={{ handle: planet.handle }}
          className="truncate font-display font-semibold tracking-[-0.01em] hover:underline focus-visible:underline"
        >
          {label.name}
        </Link>
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate font-mono text-xs text-muted-foreground">{label.handle}</span>
          {planet.orbitsMe && <Badge variant="secondary">Orbits you</Badge>}
        </span>
        {planet.bio && <p className="line-clamp-1 text-sm text-muted-foreground">{planet.bio}</p>}
      </div>
      {isYou ? <span className="font-mono text-xs text-muted-foreground">You</span> : <OrbitButton planet={planet} />}
    </li>
  )
}
