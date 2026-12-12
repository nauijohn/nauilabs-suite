import { relativeTime } from '#lib/relative-time'
import type { FieldWindow, Launch } from '#services/launches.service'
import type { Planet } from '#services/planets.service'

/**
 * Where things sit on the Field's map: your planet in the centre, your
 * satellites on three orbits around it, and your launches further out the
 * older they are. Pure maths, so the scene (FieldMap) only draws.
 *
 * Distances are in view units: the scene's viewBox is `-200 -200 400 400`,
 * centred on the planet.
 */
export const MAP = {
  /** The planet's radius. */
  planet: 24,
  /** Where a launch from this instant sits: just clear of the planet. */
  inner: 40,
  /** The outer ring: a launch as old as the zoom window. */
  outer: 172,
} as const

export const DAY_MS = 86_400_000

/** A dashed ring marking an age, and what it says. */
export interface Ring {
  readonly r: number
  readonly label: string
}

/** A launch with its distance from the planet and the direction it left in (degrees). */
export interface PlacedLaunch {
  readonly launch: Launch
  readonly r: number
  readonly angle: number
}

/** A satellite with the orbit it rides (0 is closest) and where on it it starts (degrees). */
export interface PlacedSatellite {
  readonly planet: Planet
  readonly orbit: 0 | 1 | 2
  readonly start: number
}

const FIXED_WINDOW_DAYS = { '7d': 7, '30d': 30, '365d': 365 } as const

/**
 * How much time the map spans. The fixed windows are their own length;
 * "Everything" spans the planet's whole life, since nothing it launched can
 * be older. Never shorter than a day, so a brand-new planet still has rings.
 */
export function windowMs(window: FieldWindow, planetCreatedAt: string, now: number): number {
  if (window !== 'all') return FIXED_WINDOW_DAYS[window] * DAY_MS
  const lived = now - Date.parse(planetCreatedAt)
  return Number.isFinite(lived) ? Math.max(lived, DAY_MS) : DAY_MS
}

/**
 * How far from the planet's centre a launch of this age sits.
 *
 * TODO(you): write the body. This is the rule that gives the map its shape.
 *
 * The contract (pinned by map.spec.ts):
 *   - age 0                → exactly MAP.inner
 *   - age === windowMs     → exactly MAP.outer
 *   - older is never closer (the result never decreases as age grows)
 *   - clamped: a negative age (clock skew) gives MAP.inner, an age past the
 *     window gives MAP.outer
 *
 * The choice:
 *   - Linear (distance grows evenly with age) is the honest picture, but most
 *     launches people care about are recent, so they bunch up against the
 *     planet while the outer two thirds sit nearly empty.
 *   - A curve that rises fast and then flattens (a square root, say) spreads
 *     today's launches apart and squeezes the old ones together at the edge.
 *     The rings come from this same function, so they bunch the same way:
 *     at the 7-day zoom the "1 day" ring moves well out from the planet.
 */
export function launchRadius(ageMs: number, windowMs: number): number {
  // Placeholder so the map runs: linear. Replace with the rule you choose.
  const travelled = Math.min(1, Math.max(0, ageMs / windowMs))
  return MAP.inner + (MAP.outer - MAP.inner) * travelled
}

const HOUR_MS = 3_600_000
const plural = (count: number, unit: string) => `${count} ${unit}${count === 1 ? '' : 's'}`

/**
 * An age in words, as a ring is labelled: "8 hours", "12 days", "6 months",
 * "3.6 years". Each unit hands over late enough that the thirds of any
 * planet's life read differently: a day-old planet gets hours, a
 * two-month-old one days.
 */
export function ageLabel(ms: number): string {
  const hours = Math.max(1, Math.round(ms / HOUR_MS))
  if (hours < 48 && hours % 24 !== 0) return plural(hours, 'hour')
  const days = Math.max(1, Math.round(ms / DAY_MS))
  if (days < 60) return plural(days, 'day')
  if (days < 730) {
    const months = Math.round(days / 30.44)
    return months % 12 === 0 ? plural(months / 12, 'year') : plural(months, 'month')
  }
  return plural(Math.round((days / 365.25) * 10) / 10, 'year')
}

/** The fixed windows' rings: age in days, and the label (a 30-day view says "30 days", not "1 month"). */
const RING_MARKS: Record<Exclude<FieldWindow, 'all'>, ReadonlyArray<readonly [days: number, label: string]>> = {
  '7d': [[1, '1 day'], [3, '3 days'], [7, '7 days']],
  '30d': [[7, '7 days'], [14, '14 days'], [30, '30 days']],
  '365d': [[30, '1 month'], [182, '6 months'], [365, '1 year']],
}

/** The three age rings for a zoom level. "Everything" marks thirds of the planet's life. */
export function ringsFor(window: FieldWindow, windowMs: number): ReadonlyArray<Ring> {
  const marks =
    window === 'all'
      ? [1, 2, 3].map((third) => [(windowMs * third) / 3, ageLabel((windowMs * third) / 3)] as const)
      : RING_MARKS[window].map(([days, label]) => [days * DAY_MS, label] as const)
  return marks.map(([age, label]) => ({ r: launchRadius(age, windowMs), label }))
}

/** The direction a launch left in, 0–359 degrees: taken from its id, so it never moves between visits. */
export function launchAngle(id: string): number {
  let hash = 0
  for (const char of id) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0
  // The golden angle keeps ids that differ only in their last character from landing side by side.
  return Math.round((Math.abs(hash) * 137.508) % 360) % 360
}

/** The launches no older than the window, newest first, each with its place on the map. */
export function placeLaunches(launches: ReadonlyArray<Launch>, windowMs: number, now: number): ReadonlyArray<PlacedLaunch> {
  return launches
    .map((launch) => ({ launch, age: now - Date.parse(launch.createdAt) }))
    .filter(({ age }) => Number.isFinite(age) && age <= windowMs)
    .sort((a, b) => a.age - b.age)
    .map(({ launch, age }) => ({ launch, r: launchRadius(age, windowMs), angle: launchAngle(launch.id) }))
}

/** Where the first satellite on each orbit starts, so the three orbits don't line up. */
const ORBIT_OFFSETS = [20, 80, 140] as const

/** Satellites dealt onto the three orbits in turn, in the order given, evenly spaced along each. */
export function placeSatellites(planets: ReadonlyArray<Planet>): ReadonlyArray<PlacedSatellite> {
  return planets.map((planet, index) => {
    const orbit = (index % 3) as 0 | 1 | 2
    const onThisOrbit = Math.ceil((planets.length - orbit) / 3)
    return { planet, orbit, start: (ORBIT_OFFSETS[orbit] + (Math.floor(index / 3) * 360) / onThisOrbit) % 360 }
  })
}

/** The start of a launch on one line, with an ellipsis when there was more. */
export function excerpt(text: string, max: number): string {
  const line = text.replace(/\s+/g, ' ').trim()
  return line.length > max ? `${line.slice(0, max)}…` : line
}

/** When a launch left, in words that read aloud: "just now", "3d ago", "on 2 Nov". */
export function launchedWhen(createdAt: string, now: number): string {
  const when = relativeTime(createdAt, now)
  if (when === 'now') return 'just now'
  return /^\d+[mhd]$/.test(when) ? `${when} ago` : `on ${when}`
}
