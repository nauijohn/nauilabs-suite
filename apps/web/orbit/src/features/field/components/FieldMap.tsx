import { Button } from '@nauilabs/ui/components/button'
import { cn } from '@nauilabs/ui/lib/utils'
import { Link } from '@tanstack/react-router'
import { PauseIcon, PlayIcon } from 'lucide-react'
import { type KeyboardEvent, useState } from 'react'

import type { FieldWindow, Launch } from '#services/launches.service'
import type { Planet } from '#services/planets.service'

import { planetLabel } from '#lib/author'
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
 */

/** Satellites ride tilted ellipses: circles squashed by SQUASH, as on the sign-in scene. */
const SQUASH = 0.42
const TILT = -24

/** Stops an animation while the map is pointed at, focused in, or paused. Written out whole for Tailwind. */
const HOLD =
  'group-hover/map:[animation-play-state:paused] group-focus-within/map:[animation-play-state:paused] group-data-[paused=true]/map:[animation-play-state:paused]'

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
  now = Date.now(),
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
  /** The moment ages are measured from; tests pin it. */
  now?: number
  onOpenLaunch: (id: string) => void
  className?: string
}) {
  const [paused, setPaused] = useState(false)
  const span = windowMs(window, planet.createdAt, now)
  const you = planetLabel(planet)

  return (
    <div data-map="" data-paused={paused ? 'true' : undefined} className={cn('group/map relative', className)}>
      <svg
        viewBox="-200 -200 400 400"
        role="group"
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
          <linearGradient id="field-map-trail" x1="0" x2="1">
            <stop offset="0%" stopColor="rgb(247 241 233 / 0)" />
            <stop offset="100%" stopColor="rgb(247 241 233 / 0.7)" />
          </linearGradient>
        </defs>

        <circle r="120" fill="url(#field-map-glow)" />

        {/* Age rings: how far a launch of that age has travelled. */}
        {ringsFor(window, span).map(({ r, label }) => (
          <g key={label} aria-hidden="true">
            <circle r={r} fill="none" strokeDasharray="2 5" className="stroke-foreground/20" />
            <text
              data-ring=""
              x={r * 0.74 + 4}
              y={r * 0.74 + 4}
              className="fill-muted-foreground font-mono text-[5.5px] tracking-[0.1em] uppercase"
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
        {placeLaunches(launches, span, now).map(({ launch, r, angle }, index) => (
          <g key={launch.id} transform={`rotate(${angle})`}>
            <g className={cn('motion-safe:animate-fly-out', DELAYS[index % DELAYS.length])}>
              <g transform={`translate(${r} 0)`}>
                <LaunchDot launch={launch} now={now} onOpen={() => onOpenLaunch(launch.id)} />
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
                      <SatelliteDot planet={satellite} />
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

/** One satellite: a planet that orbits this one, as its initials in its own colour. Opens that planet. */
function SatelliteDot({ planet }: { planet: Planet }) {
  const label = planetLabel(planet)
  const tone = TONES[label.tone % TONES.length]!
  return (
    <Link
      to="/planets/$handle"
      params={{ handle: planet.handle }}
      data-satellite={planet.handle}
      aria-label={`${label.name}, ${label.handle}, satellite`}
      className="group/item outline-none"
    >
      {/* A wider target than the dot itself. */}
      <circle r="11" className="fill-transparent" />
      <circle r="7.5" className={cn(tone.dot, 'stroke-bronze/50')} />
      <text y="2" textAnchor="middle" aria-hidden="true" className={cn(tone.ink, 'font-mono text-[5.5px] font-semibold')}>
        {label.initials}
      </text>
      <circle r="10" className={FOCUS_RING} />
    </Link>
  )
}

/** One launch: a particle with a trail pointing back at the planet. Opens its conversation. */
function LaunchDot({ launch, now, onOpen }: { launch: Launch; now: number; onOpen: () => void }) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onOpen()
  }
  return (
    <g
      role="link"
      tabIndex={0}
      data-launch={launch.id}
      aria-label={`Launched ${launchedWhen(launch.createdAt, now)}: ${excerpt(launch.content, 80)}`}
      onClick={onOpen}
      onKeyDown={onKeyDown}
      className="group/item cursor-pointer outline-none"
    >
      {/* A wider target than the particle itself. */}
      <circle r="9" className="fill-transparent" />
      <line
        x1="-15"
        x2="-3"
        stroke="url(#field-map-trail)"
        strokeWidth="1.5"
        strokeLinecap="round"
        className={cn('motion-safe:animate-shimmer', HOLD)}
      />
      <circle r="3" className="fill-foreground transition-[r] group-hover/item:[r:4px]" />
      <circle r="7" className={FOCUS_RING} />
    </g>
  )
}
