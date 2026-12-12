import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Slider } from '@nauilabs/ui/components/slider'
import { useQuery } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import { Component, lazy, type ReactNode, Suspense, useEffect, useId, useRef, useState } from 'react'

import { planetLabel } from '#lib/author'
import { getPlanetLaunches } from '#services/launches.service'
import { getSatellites, type Planet } from '#services/planets.service'

import { placeLaunches } from '../lib/map'
import { writeFailure } from '../lib/messages'
import { DEFAULT_SPAN, emptySpan, longestSpan, positionOf, scrollSpan, spanAt, spanLabel } from '../lib/span'
import { supportsWebGL } from '../lib/webgl'
import { FieldMap } from './FieldMap'

/** The 3D map and three.js with it, fetched only when a map is opened. */
const FieldMap3D = lazy(() => import('./FieldMap3D'))

/** How many launches the server sends for one planet (PROFILE_LAUNCHES in the backend): its newest. */
const NEWEST_LAUNCHES = 50

/** The slider's steps from "a day" to "everything". */
const SLIDER_STEPS = 1000

/**
 * A planet's map: loads its satellites and its launches, draws them, and says
 * underneath what the picture can't: that nobody orbits it yet, that the span
 * is empty, or that some were left off. On the Field it is your planet; on a
 * profile, theirs.
 *
 * Scrolling over the map changes how far back it looks, from a day to the
 * planet's whole life; the slider underneath does the same for a keyboard or
 * a finger. Once the span can go no further, the wheel scrolls the page again.
 *
 * The map is 3D (FieldMap3D) where the browser can draw it. Without WebGL, or
 * if the 3D scene fails, the flat map takes its place: same data, same cards.
 */
export function FieldMapView({
  planet,
  mine,
  onOpenLaunch,
}: {
  /** The planet in the centre of the map. */
  planet: Planet
  /** Whether it is the signed-in person's own: the words underneath say "you" or the planet's name. */
  mine: boolean
  onOpenLaunch: (id: string) => void
}) {
  const satellites = useQuery(getSatellites(planet.handle))
  const launches = useQuery(getPlanetLaunches(planet.handle))
  // Ages are measured from when the map opened: read once, so drawing it stays pure.
  const [now] = useState(() => Date.now())
  const longest = longestSpan(planet.createdAt, now)
  const [chosen, setSpan] = useState(DEFAULT_SPAN)
  // A planet younger than the span that was chosen (a profile opened after a long-lived one) is shown whole.
  const span = Math.min(chosen, longest)
  const spanTitle = useId()

  // The wheel over the map belongs to time. React's own wheel handler can't stop the page scrolling, so this listens directly.
  // The frame is held in state, not a ref: it goes away while "The map didn’t load" is up, and the one that comes back needs the listener too.
  const [frame, setFrame] = useState<HTMLDivElement | null>(null)
  const latest = useRef({ span, longest })
  useEffect(() => {
    latest.current = { span, longest }
  }, [span, longest])
  useEffect(() => {
    if (!frame) return
    const wheel = (event: WheelEvent) => {
      // A pinch (which arrives as ctrl + wheel) and a sideways swipe are the browser's: zoom, and back.
      if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
      const next = scrollSpan(latest.current.span, event.deltaY, latest.current.longest)
      // At either end the span has nowhere to go: leave the wheel to the page.
      if (next === latest.current.span) return
      event.preventDefault()
      latest.current = { ...latest.current, span: next }
      setSpan(next)
    }
    frame.addEventListener('wheel', wheel, { passive: false })
    return () => frame.removeEventListener('wheel', wheel)
  }, [frame])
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
  const name = planetLabel(planet).name
  const map = {
    planet,
    satellites: loaded?.satellites ?? [],
    launches: loaded?.launches ?? [],
    span,
    now,
    onOpenLaunch,
    className: 'size-full min-h-0',
  }

  return (
    <section
      aria-label="Map"
      aria-busy={loaded === null}
      className="grid min-h-0 grid-rows-[minmax(12rem,1fr)_auto] justify-items-center gap-3 overflow-y-auto overscroll-y-contain pt-3 pb-6"
    >
      <div ref={setFrame} data-map-frame="" className="size-full min-h-0">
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
      </div>

      <div className="grid w-full max-w-sm justify-items-center gap-2 px-2">
        <p id={spanTitle} className="font-mono text-xs text-muted-foreground">
          <span className="sr-only">How far back: </span>
          <span className="text-foreground">{spanLabel(span, longest)}</span>
        </p>
        <Slider
          aria-labelledby={spanTitle}
          min={0}
          max={SLIDER_STEPS}
          // One thumb: the component draws a thumb per value in the list.
          value={[Math.round(positionOf(span, longest) * SLIDER_STEPS)]}
          onValueChange={(value) => setSpan(spanAt((Array.isArray(value) ? value[0]! : value) / SLIDER_STEPS, longest))}
        />
      </div>

      {loaded && (
        <div className="grid justify-items-center gap-2 text-center text-sm text-muted-foreground">
          {loaded.satellites.length === 0 ? (
            <p>No satellites yet. When someone orbits {mine ? 'you' : name}, they’ll circle here.</p>
          ) : (
            planet.satellites > loaded.satellites.length && (
              <p className="font-mono text-xs">
                {loaded.satellites.length} of {planet.satellites} satellites
              </p>
            )
          )}
          {placeLaunches(loaded.launches, span, now).length === 0 && (
            <>
              <p>{emptySpan(span, longest, mine ? null : name)}</p>
              {span < longest && loaded.launches.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => setSpan(longest)}>
                  Show everything
                </Button>
              )}
            </>
          )}
          {loaded.launches.length >= NEWEST_LAUNCHES && (
            <p className="font-mono text-xs">
              {mine ? 'Your' : 'Their'} {NEWEST_LAUNCHES} newest launches
            </p>
          )}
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
