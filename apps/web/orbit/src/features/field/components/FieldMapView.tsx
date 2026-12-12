import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { useQuery } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import { Component, lazy, type ReactNode, Suspense, useState } from 'react'

import { type FieldWindow, getPlanetLaunches } from '#services/launches.service'
import { getSatellites, type Planet } from '#services/planets.service'

import { placeLaunches, windowMs } from '../lib/map'
import { writeFailure } from '../lib/messages'
import { supportsWebGL } from '../lib/webgl'
import { emptyMap, nextWiderWindow } from '../lib/zoom'
import { FieldMap } from './FieldMap'

/** The 3D map and three.js with it, fetched only when the Map view is opened. */
const FieldMap3D = lazy(() => import('./FieldMap3D'))

/** How many launches the server sends for one planet (PROFILE_LAUNCHES in the backend): its newest. */
const NEWEST_LAUNCHES = 50

/**
 * The Field's Map view: loads your satellites and your own launches, draws
 * them (FieldMap), and says underneath what the picture can't: that nobody
 * orbits you yet, that the window is empty, or that some were left off.
 *
 * The map is 3D (FieldMap3D) where the browser can draw it. Without WebGL, or
 * if the 3D scene fails, the flat map takes its place: same data, same cards.
 */
export function FieldMapView({
  planet,
  zoom,
  onZoom,
  onOpenLaunch,
}: {
  /** Your planet: the centre of the map. */
  planet: Planet
  zoom: FieldWindow
  onZoom: (zoom: FieldWindow) => void
  onOpenLaunch: (id: string) => void
}) {
  const satellites = useQuery(getSatellites(planet.handle))
  const launches = useQuery(getPlanetLaunches(planet.handle))
  // Ages are measured from when the map opened: read once, so drawing it stays pure.
  const [now] = useState(() => Date.now())
  // Asked once: the answer doesn't change, and asking makes a canvas.
  const [webgl] = useState(supportsWebGL)
  /** The 3D scene said it can no longer draw. The flat map takes over until the page is opened again. */
  const [lost, setLost] = useState(false)
  const failed = satellites.isError ? satellites.error : launches.isError ? launches.error : null

  if (failed) {
    return (
      <div className="pt-5">
        <Alert variant="destructive" className="glass-soft border-0">
          <CircleAlertIcon />
          <AlertTitle>The map didn’t load</AlertTitle>
          <AlertDescription className="grid gap-3">
            {writeFailure(failed).replace('That didn’t go through.', 'Something went wrong.')}
            <Button
              variant="outline"
              className="w-fit"
              onClick={() => {
                if (satellites.isError) void satellites.refetch()
                if (launches.isError) void launches.refetch()
              }}
            >
              Try again
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  // Both or nothing: half a map would say "no satellites" while they are still on their way.
  const loaded = satellites.data && launches.data ? { satellites: satellites.data, launches: launches.data } : null
  const wider = nextWiderWindow(zoom)
  const map = {
    planet,
    satellites: loaded?.satellites ?? [],
    launches: loaded?.launches ?? [],
    window: zoom,
    now,
    onOpenLaunch,
    className: 'size-full min-h-0',
  }

  return (
    <section
      aria-label="Map"
      aria-busy={loaded === null}
      className="grid min-h-0 grid-rows-[minmax(12rem,1fr)_auto] justify-items-center gap-2 overflow-y-auto overscroll-y-contain pt-3 pb-6"
    >
      {webgl && !lost ? (
        <MapBoundary fallback={<FieldMap {...map} />}>
          <Suspense
            fallback={
              <p className={`${map.className} grid place-items-center font-mono text-xs text-muted-foreground`}>Loading the map…</p>
            }
          >
            <FieldMap3D {...map} onFail={() => setLost(true)} />
          </Suspense>
        </MapBoundary>
      ) : (
        <FieldMap {...map} />
      )}
      {loaded && (
        <div className="grid justify-items-center gap-2 text-center text-sm text-muted-foreground">
          {loaded.satellites.length === 0 ? (
            <p>No satellites yet. When someone orbits you, they’ll circle here.</p>
          ) : (
            planet.satellites > loaded.satellites.length && (
              <p className="font-mono text-xs">
                {loaded.satellites.length} of {planet.satellites} satellites
              </p>
            )
          )}
          {placeLaunches(loaded.launches, windowMs(zoom, planet.createdAt, now), now).length === 0 && (
            <>
              <p>{emptyMap(zoom)}</p>
              {wider && (
                <Button variant="outline" size="sm" onClick={() => onZoom(wider)}>
                  Zoom out
                </Button>
              )}
            </>
          )}
          {loaded.launches.length >= NEWEST_LAUNCHES && <p className="font-mono text-xs">Your {NEWEST_LAUNCHES} newest launches</p>}
        </div>
      )}
    </section>
  )
}

/**
 * Catches a 3D scene that throws (its code won't download, the renderer can't
 * start) and shows the flat map instead. A lost graphics context throws
 * nothing; the scene reports that through `onFail`.
 */
class MapBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
