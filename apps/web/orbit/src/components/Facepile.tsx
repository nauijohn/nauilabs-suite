import { echoedBy, planetLabel } from '#lib/author'

import { Monogram } from './Monogram'

/**
 * Who joined in: overlapping monograms of the planets shown, then "+N" for the
 * rest. Read out as one sentence ("Echoed by June Park and 2 others").
 */
export function Facepile({
  planets,
  total,
}: {
  planets: ReadonlyArray<{ readonly handle: string; readonly displayName: string }>
  total: number
}) {
  if (planets.length === 0) return null
  const labels = planets.map(planetLabel)
  const more = total - planets.length
  return (
    <span className="flex items-center">
      <span className="sr-only">{echoedBy(labels.map((l) => l.name), total)}</span>
      <span aria-hidden="true" className="flex -space-x-1.5">
        {labels.map((label) => (
          <Monogram key={label.handle} size="xs" tone={label.tone} initials={label.initials} className="ring-2 ring-card" />
        ))}
      </span>
      {more > 0 && <span aria-hidden="true" className="ml-1.5 font-mono text-xs text-muted-foreground tabular-nums">+{more}</span>}
    </span>
  )
}
