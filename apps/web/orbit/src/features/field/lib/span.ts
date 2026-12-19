import { ageLabel, DAY_MS } from './map'

/**
 * How far back a planet's map looks: its span, in milliseconds. Scrolling over
 * the map changes it, from a day to the planet's whole life. There are no
 * fixed steps and no paging.
 */

/** The shortest span: the last day. */
export const MIN_SPAN = DAY_MS

/** Where a map opens: the last week. */
export const DEFAULT_SPAN = 7 * DAY_MS

/** How much one unit of wheel travel multiplies the span by (as a power of e). A mouse notch is about 100 units: ×1.1. */
const WHEEL_RATE = 0.001

/**
 * The longest span for a planet: its whole life, since nothing it launched can
 * be older. Never shorter than the default week, so a new planet's map still
 * has somewhere to scroll.
 */
export function longestSpan(planetCreatedAt: string, now: number): number {
  const lived = now - Date.parse(planetCreatedAt)
  return Number.isFinite(lived) ? Math.max(lived, DEFAULT_SPAN) : DEFAULT_SPAN
}

const clamp = (span: number, longest: number) => Math.min(longest, Math.max(MIN_SPAN, span))

/**
 * The span after the wheel moves by `deltaY`: down reaches further back, up
 * comes closer to now. It multiplies, so a notch feels the same at a week as
 * at a year, and the same travel back undoes it.
 */
export function scrollSpan(span: number, deltaY: number, longest: number): number {
  if (!Number.isFinite(deltaY)) return span
  return clamp(span * Math.exp(deltaY * WHEEL_RATE), longest)
}

/**
 * The span at a slider position from 0 (a day) to 1 (everything). The scale is
 * logarithmic for the same reason the wheel multiplies: the short spans are
 * the ones people look at, and a straight scale would squeeze them into the
 * first few pixels.
 */
export function spanAt(position: number, longest: number): number {
  const along = Math.min(1, Math.max(0, position))
  // The ends exactly: a power of a float can land a hair short of `longest`, and then it isn't "Everything".
  if (along >= 1) return longest
  if (along <= 0) return MIN_SPAN
  return clamp(MIN_SPAN * (longest / MIN_SPAN) ** along, longest)
}

/** Where a span sits on the slider, from 0 to 1. */
export function positionOf(span: number, longest: number): number {
  if (longest <= MIN_SPAN) return 1
  return Math.log(clamp(span, longest) / MIN_SPAN) / Math.log(longest / MIN_SPAN)
}

/** "7 days", but "day" for one: it follows "the last". */
const length = (span: number) => ageLabel(span).replace(/^1 /, '')

/** What the map says it is showing: "Last 7 days", or "Everything" at the far end. */
export function spanLabel(span: number, longest: number): string {
  return span >= longest ? 'Everything' : `Last ${length(span)}`
}

/** The map's line when nothing was launched in the span. `name` is whose map it is; null means yours. */
export function emptySpan(span: number, longest: number, name: string | null): string {
  const who = name === null ? 'You haven’t' : `${name} hasn’t`
  return span >= longest ? `${who} launched anything yet.` : `${who} launched anything in the last ${length(span)}.`
}
