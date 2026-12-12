import { Button } from '@nauilabs/ui/components/button'
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@nauilabs/ui/components/hover-card'
import { cn } from '@nauilabs/ui/lib/utils'
import { Link } from '@tanstack/react-router'
import { PauseIcon, PlayIcon } from 'lucide-react'
import { type MouseEvent, useRef, useState } from 'react'

import type { FieldWindow, Launch } from '#services/launches.service'
import type { Planet } from '#services/planets.service'

import { planetLabel } from '#lib/author'
import { LaunchPeek } from './LaunchPeek'
import { SatelliteCard } from './SatelliteCard'
import { excerpt, launchedWhen, MAP, placeLaunches, placeSatellites, ringsFor, windowMs } from '../lib/map'

/**
 * The Field as a map: your planet in the centre, the planets that orbit you
 * circling it as satellites, and your own launches further out the older they
 * are. Where everything sits comes from ../lib/map; this only draws it.
 *
 * Built like the sign-in scene (OrbitScene): the viewBox is centred on the
 * planet, so CSS rotation and scaling on a group turn and travel around it
 * with no origin maths, and every data-driven position is an SVG attribute.
 *
 * Pointing at the map, focusing anything on it, or pressing Pause stops the
 * motion, so a moving satellite never has to be chased. With reduced motion
 * nothing moves at all.
 *
 * Each satellite and launch opens a card (the shared hover-card, which anchors
 * to SVG elements) on hover and on keyboard focus. On touch there is no hover,
 * so the first tap opens the card and the card holds the way in.
 */

/** Satellites ride tilted ellipses: circles squashed by SQUASH, as on the sign-in scene. */
const SQUASH = 0.42
const TILT = -24

/**
 * Stops an animation while the map is pointed at or paused. Keyboard focus on
 * a satellite or launch opens its card, which pauses the map too; focus alone
 * must not, or the Pause button would freeze the scene just by being focused.
 * Written out whole for Tailwind.
 */
const HOLD = 'group-hover/map:[animation-play-state:paused] group-data-[paused=true]/map:[animation-play-state:paused]'

const FAST = `motion-safe:animate-orbit motion-safe:[animation-duration:44s] ${HOLD}`
const MID = `motion-safe:animate-orbit motion-safe:[animation-duration:72s] ${HOLD}`
const SLOW = `motion-safe:animate-orbit motion-safe:[animation-duration:110s] ${HOLD}`
const REVERSE = 'motion-safe:[animation-direction:reverse]'

/**
 * The three orbits, closest first. `spin` carries a satellite around the
 * planet; `counter` turns it back at the same speed so its initials stay
 * upright. The middle orbit runs the other way.
 */
const ORBITS = [
  { r: 58, spin: FAST, counter: `${FAST} ${REVERSE}` },
  { r: 102, spin: `${MID} ${REVERSE}`, counter: MID },
  { r: 148, spin: SLOW, counter: `${SLOW} ${REVERSE}` },
] as const

/** Literal classes per planet tone (the `--planet-*` tokens), so Tailwind sees them all. */
const TONES = [
  { dot: 'fill-planet-0', ink: 'fill-planet-0-ink' },
  { dot: 'fill-planet-1', ink: 'fill-planet-1-ink' },
  { dot: 'fill-planet-2', ink: 'fill-planet-2-ink' },
  { dot: 'fill-planet-3', ink: 'fill-planet-3-ink' },
  { dot: 'fill-planet-4', ink: 'fill-planet-4-ink' },
  { dot: 'fill-planet-5', ink: 'fill-planet-5-ink' },
] as const

/** Launches set off a moment apart, so they don't all leave the planet at once. */
const DELAYS = [
  '',
  'motion-safe:[animation-delay:120ms]',
  'motion-safe:[animation-delay:240ms]',
  'motion-safe:[animation-delay:360ms]',
] as const

/** Shown around whatever has keyboard focus. */
const FOCUS_RING = 'fill-none stroke-ring stroke-[1.5] opacity-0 group-focus-visible/item:opacity-100'

export function FieldMap({
  planet,
  satellites,
  launches,
  window,
  now,
  onOpenLaunch,
  className,
}: {
  /** The planet in the centre. */
  planet: Planet
  /** The planets orbiting it, the latest to join first. */
  satellites: ReadonlyArray<Planet>
  /** What this planet launched. Anything older than the window is left out. */
  launches: ReadonlyArray<Launch>
  window: FieldWindow
  /** The moment ages are measured from. */
  now: number
  onOpenLaunch: (id: string) => void
  className?: string
}) {
  const [paused, setPaused] = useState(false)
  /** Whose card is open, if any: one at a time, and the map holds still while it is. */
  const [pointed, setPointed] = useState<string | null>(null)
  const span = windowMs(window, planet.createdAt, now)
  const placedLaunches = placeLaunches(launches, span, now)
  const launchKey = (id: string) => `launch:${id}`
  const satelliteKey = (id: string) => `satellite:${id}`
  // A card whose satellite or launch has since gone (it left orbit, or aged out) no longer holds the map still.
  const cardOpen =
    pointed !== null &&
    (placedLaunches.some(({ launch }) => launchKey(launch.id) === pointed) ||
      satellites.some((satellite) => satelliteKey(satellite.userId) === pointed))
  const card = (key: string) => ({
    open: pointed === key,
    onOpenChange: (open: boolean) => setPointed((was) => (open ? key : was === key ? null : was)),
  })
  const you = planetLabel(planet)

  return (
    <div data-map="" data-paused={paused || cardOpen ? 'true' : undefined} className={cn('group/map relative', className)}>
      {/* No role: the links inside must stay reachable, which `img` would hide. */}
      <svg
        viewBox="-200 -200 400 400"
        aria-label={`${you.name}’s planet, the satellites orbiting it, and its launches`}
        className="size-full"
      >
        <defs>
          <radialGradient id="field-map-planet" cx="35%" cy="30%" r="80%">
            <stop offset="0%" stopColor="rgb(247 241 233)" />
            <stop offset="55%" stopColor="rgb(214 200 180)" />
            <stop offset="100%" stopColor="rgb(120 102 80)" />
          </radialGradient>
          <radialGradient id="field-map-glow">
            <stop offset="0%" stopColor="rgb(184 152 114 / 0.28)" />
            <stop offset="100%" stopColor="rgb(184 152 114 / 0)" />
          </radialGradient>
          {/* In user space: a horizontal line has no height, so a bounding-box gradient would not paint. */}
          <linearGradient id="field-map-trail" gradientUnits="userSpaceOnUse" x1="-16" x2="-3">
            <stop offset="0%" stopColor="rgb(247 241 233 / 0)" />
            <stop offset="100%" stopColor="rgb(247 241 233 / 0.7)" />
          </linearGradient>
        </defs>

        <circle r="120" fill="url(#field-map-glow)" />

        {/* Age rings: how far a launch of that age has travelled. */}
        {ringsFor(window, span).map(({ r, label }, index) => (
          <g key={index} aria-hidden="true">
            <circle r={r} fill="none" strokeDasharray="2 5" className="stroke-foreground/20" />
            <text
              data-ring=""
              x={r * 0.74 + 4}
              y={r * 0.74 + 4}
              className="fill-muted-foreground font-mono text-[7px] tracking-[0.1em] uppercase"
            >
              {label}
            </text>
          </g>
        ))}

        {/* The paths the satellites ride. */}
        {ORBITS.map(({ r }) => (
          <ellipse key={r} rx={r} ry={r * SQUASH} transform={`rotate(${TILT})`} fill="none" className="stroke-bronze/30" />
        ))}

        {/* Launches, newest first, so Tab walks them in that order. */}
        {placedLaunches.map(({ launch, r, angle }, index) => (
          <g key={launch.id} transform={`rotate(${angle})`}>
            <g className={cn('motion-safe:animate-fly-out', DELAYS[index % DELAYS.length])}>
              <g transform={`translate(${r} 0)`}>
                <LaunchDot launch={launch} now={now} onOpen={() => onOpenLaunch(launch.id)} {...card(launchKey(launch.id))} />
              </g>
            </g>
          </g>
        ))}

        {/* You. */}
        <g data-planet="" aria-hidden="true">
          <circle r={MAP.planet} fill="url(#field-map-planet)" />
          <text y="3.5" textAnchor="middle" className="fill-espresso font-mono text-[10px] font-medium tracking-[0.1em]">
            {you.initials}
          </text>
        </g>

        {/* Satellites, drawn last so they pass in front of the planet. */}
        {placeSatellites(satellites).map(({ planet: satellite, orbit, start }) => {
          const { r, spin, counter } = ORBITS[orbit]
          return (
            <g key={satellite.userId} transform={`rotate(${TILT}) scale(1 ${SQUASH})`}>
              <g className={spin}>
                <g transform={`rotate(${start}) translate(${r} 0) rotate(${-start})`}>
                  <g className={counter}>
                    <g transform={`scale(1 ${1 / SQUASH})`}>
                      <SatelliteDot planet={satellite} {...card(satelliteKey(satellite.userId))} />
                    </g>
                  </g>
                </g>
              </g>
            </g>
          )
        })}
      </svg>

      <Button
        variant="ghost"
        size="sm"
        className="absolute right-1 bottom-1 text-muted-foreground motion-reduce:hidden"
        onClick={() => setPaused((was) => !was)}
      >
        {paused ? <PlayIcon /> : <PauseIcon />}
        {paused ? 'Play' : 'Pause'}
      </Button>
    </div>
  )
}

/** A card's open state, owned by the map so only one shows at a time. */
interface CardState {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Touch has no hover, so a tap that would have gone straight through opens the
 * card first. `peeked` returns true when it did, and the caller leaves the tap
 * at that. A mouse click or the keyboard (a click with no detail) always goes
 * through, whatever a finger did before.
 */
function useTapToPeek({ open, onOpenChange }: CardState) {
  /** For browsers whose click doesn't say what made it: the last pointer that went down here. */
  const lastPointer = useRef('')
  return {
    onPointerDown: (event: { pointerType: string }) => {
      lastPointer.current = event.pointerType
    },
    peeked: (event: MouseEvent) => {
      const pointer = (event.nativeEvent as { pointerType?: string }).pointerType ?? lastPointer.current
      if (event.detail === 0 || pointer !== 'touch' || open) return false
      event.preventDefault()
      onOpenChange(true)
      return true
    },
  }
}

/** One satellite: a planet that orbits this one, as its initials in its own colour. Opens that planet. */
function SatelliteDot({ planet, ...card }: { planet: Planet } & CardState) {
  const label = planetLabel(planet)
  const tone = TONES[label.tone % TONES.length]!
  const tap = useTapToPeek(card)
  return (
    <HoverCard {...card}>
      <HoverCardTrigger
        delay={120}
        render={<Link to="/planets/$handle" params={{ handle: planet.handle }} />}
        data-satellite={planet.handle}
        aria-label={`${label.name}, ${label.handle}, satellite`}
        className="group/item outline-none"
        onPointerDown={tap.onPointerDown}
        onClick={tap.peeked}
      >
        {/* A target wide enough for a finger, whatever the dot's size. */}
        <circle data-hit="" r="14" className="fill-transparent" />
        <circle r="9" className={cn(tone.dot, 'stroke-bronze/50')} />
        <text y="2.5" textAnchor="middle" aria-hidden="true" className={cn(tone.ink, 'font-mono text-[7px] font-semibold')}>
          {label.initials}
        </text>
        <circle r="12" className={FOCUS_RING} />
      </HoverCardTrigger>
      <HoverCardContent side="top" sideOffset={8}>
        <SatelliteCard planet={planet} />
      </HoverCardContent>
    </HoverCard>
  )
}

/**
 * One launch: a particle with a trail pointing back at the planet. A real
 * link to its conversation (`?launch=`), so Enter and "open in new tab" work;
 * a plain click opens the panel in place.
 */
function LaunchDot({ launch, now, onOpen, ...card }: { launch: Launch; now: number; onOpen: () => void } & CardState) {
  const tap = useTapToPeek(card)
  const open = () => {
    card.onOpenChange(false)
    onOpen()
  }
  return (
    <HoverCard {...card}>
      <HoverCardTrigger
        delay={120}
        href={`?launch=${encodeURIComponent(launch.id)}`}
        data-launch={launch.id}
        aria-label={`Launched ${launchedWhen(launch.createdAt, now)}: ${excerpt(launch.content, 80)}`}
        onPointerDown={tap.onPointerDown}
        onClick={(event) => {
          // A new tab or window is the browser's to open.
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          if (tap.peeked(event)) return
          event.preventDefault()
          open()
        }}
        className="group/item outline-none"
      >
        {/* A target wide enough for a finger, whatever the particle's size. */}
        <circle data-hit="" r="13" className="fill-transparent" />
        <line
          x1="-16"
          x2="-3"
          stroke="url(#field-map-trail)"
          strokeWidth="1.5"
          strokeLinecap="round"
          className={cn('motion-safe:animate-shimmer', HOLD)}
        />
        <circle r="3" className="fill-foreground transition-[r] group-hover/item:[r:4px]" />
        <circle r="7" className={FOCUS_RING} />
      </HoverCardTrigger>
      <HoverCardContent side="top" sideOffset={8}>
        <LaunchPeek launch={launch} now={now} onOpen={open} />
      </HoverCardContent>
    </HoverCard>
  )
}
