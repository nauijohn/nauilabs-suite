import { Button } from '@nauilabs/ui/components/button'
import { HoverCard, HoverCardContent } from '@nauilabs/ui/components/hover-card'
import { cn } from '@nauilabs/ui/lib/utils'
import { Canvas } from '@react-three/fiber'
import { useNavigate } from '@tanstack/react-router'
import { PauseIcon, PlayIcon } from 'lucide-react'
import { type PointerEvent, useEffect, useMemo, useRef, useState } from 'react'

import { useReducedMotion } from '#hooks/useReducedMotion'
import { planetLabel, toneOf } from '#lib/author'
import type { Launch } from '#services/launches.service'
import type { Planet } from '#services/planets.service'

import { placeLaunches, placeSatellites, ringsFor } from '../lib/map'
import { launchPoint, seedOf, WORLD } from '../lib/map3d'
import { LaunchPeek } from './LaunchPeek'
import { type Pointed, Scene } from './map3d/Scene'
import { MapList } from './MapList'
import { SatelliteCard } from './SatelliteCard'

/** Where the three rings sit: the same for every span. */
const RING_RADII = ringsFor(1).map((ring) => ring.r)

const satelliteKey = (id: string) => `satellite:${id}`
const launchKey = (id: string) => `launch:${id}`

/** How long a card waits after the pointer leaves its body, so the pointer can cross to the card. */
const LINGER_MS = 220

/**
 * A planet's map in 3D: the planet lit from one side, its satellites on
 * tilted orbits around it, and its launches travelling away past the age
 * rings. Drag to turn it. Scrolling changes how far back it looks, which is
 * FieldMapView's doing, not this file's.
 *
 * Where things sit is the same maths as the flat map (lib/map), lifted into
 * space by lib/map3d. This file is the part outside the canvas: what is
 * pointed at, the cards, Pause, and the list for anyone not using a pointer.
 *
 * The cursor over the map, an open card, or Pause holds the motion still, so
 * a moving satellite never has to be chased. With reduced motion nothing
 * moves by itself.
 *
 * A default export, because the whole file is loaded on demand (FieldMapView):
 * three.js is large, and only people who open the map should download it.
 */
export default function FieldMap3D({
  planet,
  satellites,
  launches,
  span,
  now,
  onOpenLaunch,
  onFail,
  className,
}: {
  /** The planet in the centre. */
  planet: Planet
  /** The planets orbiting it, the latest to join first. */
  satellites: ReadonlyArray<Planet>
  /** What this planet launched. Anything older than the span is left out. */
  launches: ReadonlyArray<Launch>
  /** How far back the map looks, in milliseconds. */
  span: number
  /** The moment ages are measured from. */
  now: number
  onOpenLaunch: (id: string) => void
  /**
   * The scene can no longer draw (the graphics context was lost, or a shader
   * would not build). Neither throws, so the scene has to say so.
   */
  onFail: () => void
  className?: string
}) {
  const navigate = useNavigate()
  const reducedMotion = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const [hovering, setHovering] = useState(false)
  /** What the card is about. Kept after the card shuts, so it doesn't go blank while it fades. */
  const [pointed, setPointed] = useState<Pointed | null>(null)
  const [showing, setShowing] = useState(false)
  const lingering = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(lingering.current), [])

  const placed = useMemo(() => placeLaunches(launches, span, now), [launches, span, now])
  const sceneSatellites = useMemo(
    () =>
      placeSatellites(satellites).map(({ planet: satellite, orbit, start }) => ({
        key: satelliteKey(satellite.userId),
        tone: toneOf(satellite.handle),
        seed: seedOf(satellite.handle),
        orbit,
        start,
      })),
    [satellites],
  )
  const sceneLaunches = useMemo(
    () => placed.map(({ launch, r }) => ({ key: launchKey(launch.id), point: launchPoint(launch.id, r) })),
    [placed],
  )
  // The rings never move, only their labels change, and not on every notch of the wheel. Keyed by the labels, so the scene redraws them only when the words do.
  const ringLabels = ringsFor(span)
    .map((ring) => ring.label)
    .join('\n')
  const rings = useMemo(() => {
    const labels = ringLabels.split('\n')
    return RING_RADII.map((r, index) => ({ r: r * WORLD, label: labels[index] ?? '' }))
  }, [ringLabels])
  const centre = useMemo(() => ({ tone: toneOf(planet.handle), seed: seedOf(planet.handle) }), [planet.handle])

  // Looked up each time, so a card whose satellite or launch has gone closes by itself.
  const satellite = pointed && satellites.find((candidate) => satelliteKey(candidate.userId) === pointed.key)
  const launch = pointed && placed.find((candidate) => launchKey(candidate.launch.id) === pointed.key)?.launch
  const cardOpen = showing && Boolean(satellite || launch)

  // The card hangs from the spot the pointer was at. Things hold still while it is open, so the spot stays right.
  const anchor = useMemo(
    () => (pointed ? { getBoundingClientRect: () => new DOMRect(pointed.x, pointed.y, 0, 0) } : null),
    [pointed],
  )

  function point(next: Pointed) {
    clearTimeout(lingering.current)
    setPointed(next)
    setShowing(true)
  }

  function leave() {
    clearTimeout(lingering.current)
    lingering.current = setTimeout(() => setShowing(false), LINGER_MS)
  }

  function close() {
    clearTimeout(lingering.current)
    setShowing(false)
  }

  function pick(picked: Pointed) {
    // A finger has no hover: the first tap shows the card, and the card holds the way in.
    if (picked.touch) return point(picked)
    close()
    const orbiting = satellites.find((candidate) => satelliteKey(candidate.userId) === picked.key)
    if (orbiting) return void navigate({ to: '/planets/$handle', params: { handle: orbiting.handle } })
    const launched = placed.find((candidate) => launchKey(candidate.launch.id) === picked.key)
    if (launched) onOpenLaunch(launched.launch.id)
  }

  function onHover(event: PointerEvent, over: boolean) {
    if (event.pointerType !== 'touch') setHovering(over)
  }

  const you = planetLabel(planet)
  // Reduced motion holds it for good: nothing moves unless the person moves it.
  const still = reducedMotion || paused || hovering || cardOpen

  return (
    <div
      data-map3d=""
      className={cn('relative isolate overflow-hidden rounded-xl', className)}
      onPointerEnter={(event) => onHover(event, true)}
      onPointerLeave={(event) => onHover(event, false)}
    >
      <p className="sr-only">
        {`${you.name}’s planet in space, with ${satellites.length} ${satellites.length === 1 ? 'satellite' : 'satellites'} orbiting it and ${placed.length} ${placed.length === 1 ? 'launch' : 'launches'} travelling away. Use the List button for each one.`}
      </p>
      <div
        aria-hidden="true"
        className={cn('absolute inset-0 touch-none', cardOpen ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing')}
      >
        <Canvas
          camera={{ position: [0, 5.5, 14.5], fov: 42, near: 0.1, far: 400 }}
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true }}
          // Held still, nothing changes from one frame to the next: draw only when something does.
          frameloop={still ? 'demand' : 'always'}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', onFail)
            gl.debug.onShaderError = () => onFail()
          }}
        >
          <Scene
            planet={centre}
            satellites={sceneSatellites}
            launches={sceneLaunches}
            rings={rings}
            still={still}
            reducedMotion={reducedMotion}
            onPoint={point}
            onLeave={leave}
            onPick={pick}
            onGrab={close}
          />
        </Canvas>
      </div>

      <HoverCard
        open={cardOpen}
        onOpenChange={(open) => {
          if (!open) close()
        }}
      >
        <HoverCardContent
          anchor={anchor}
          side="top"
          sideOffset={28}
          onPointerEnter={() => clearTimeout(lingering.current)}
          onPointerLeave={close}
        >
          {satellite ? (
            <SatelliteCard planet={satellite} />
          ) : launch ? (
            <LaunchPeek
              launch={launch}
              now={now}
              onOpen={() => {
                close()
                onOpenLaunch(launch.id)
              }}
            />
          ) : null}
        </HoverCardContent>
      </HoverCard>

      <div className="absolute bottom-3 left-3 flex items-center gap-2">
        <MapList satellites={satellites} launches={placed.map((candidate) => candidate.launch)} now={now} onOpenLaunch={onOpenLaunch} />
        <Button variant="outline" size="sm" className="motion-reduce:hidden" onClick={() => setPaused((was) => !was)}>
          {paused ? <PlayIcon /> : <PauseIcon />}
          {paused ? 'Play' : 'Pause'}
        </Button>
      </div>
      <p className="pointer-events-none absolute right-3 bottom-3 hidden font-mono text-xs text-muted-foreground sm:block">
        Drag to turn · scroll to go back in time
      </p>
    </div>
  )
}
