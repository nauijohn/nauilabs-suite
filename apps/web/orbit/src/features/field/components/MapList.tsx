import { Button } from '@nauilabs/ui/components/button'
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@nauilabs/ui/components/popover'
import { Link } from '@tanstack/react-router'
import { ListIcon } from 'lucide-react'
import { useState } from 'react'

import { Monogram } from '#components/Monogram'
import { planetLabel } from '#lib/author'
import type { Launch } from '#services/launches.service'
import type { Planet } from '#services/planets.service'

import { excerpt, launchedWhen } from '../lib/map'

const row = 'flex min-h-11 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-glass-hover focus-visible:bg-glass-hover focus-visible:outline-none'

/**
 * Everything on the 3D map, as a list. A 3D canvas can't be tabbed through or
 * read aloud, so this is how you reach a satellite or a launch without
 * pointing at it: satellites are links to their planets, launches open their
 * conversations.
 */
export function MapList({
  satellites,
  launches,
  now,
  onOpenLaunch,
  className,
}: {
  satellites: ReadonlyArray<Planet>
  /** The launches on the map now: those inside the zoom window. */
  launches: ReadonlyArray<Launch>
  now: number
  onOpenLaunch: (id: string) => void
  className?: string
}) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button variant="outline" size="sm" aria-label="List what is on the map" className={className} />}
      >
        <ListIcon />
        List
      </PopoverTrigger>
      <PopoverContent side="top" align="start" className="glass max-h-[min(28rem,60dvh)] w-80 gap-4 overflow-y-auto border-0 p-3 ring-0">
        <PopoverTitle className="sr-only">On the map</PopoverTitle>
        <section className="grid gap-1">
          <h3 id="map-list-satellites" className="px-2 font-mono text-xs tracking-[0.12em] text-bronze uppercase">
            Satellites
          </h3>
          {satellites.length === 0 ? (
            <p className="px-2 text-sm text-muted-foreground">No satellites yet.</p>
          ) : (
            <ul aria-labelledby="map-list-satellites" className="grid">
              {satellites.map((satellite) => {
                const label = planetLabel(satellite)
                return (
                  <li key={satellite.userId}>
                    <Link to="/planets/$handle" params={{ handle: satellite.handle }} className={row}>
                      <Monogram size="xs" tone={label.tone} initials={label.initials} />
                      <span className="min-w-0 truncate text-sm font-semibold">{label.name}</span>
                      <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">{label.handle}</span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
        <section className="grid gap-1">
          <h3 id="map-list-launches" className="px-2 font-mono text-xs tracking-[0.12em] text-bronze uppercase">
            Launches
          </h3>
          {launches.length === 0 ? (
            <p className="px-2 text-sm text-muted-foreground">No launches in this window.</p>
          ) : (
            <ul aria-labelledby="map-list-launches" className="grid">
              {launches.map((launch) => (
                <li key={launch.id}>
                  <Button variant="ghost" className={`${row} h-auto justify-start font-normal whitespace-normal`} onClick={() => {
                      // The conversation opens over the map; the list would be left open behind it.
                      setOpen(false)
                      onOpenLaunch(launch.id)
                    }}>
                    <span className="min-w-0 flex-1 text-sm leading-snug wrap-anywhere">{excerpt(launch.content, 80)}</span>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">{launchedWhen(launch.createdAt, now)}</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </PopoverContent>
    </Popover>
  )
}
