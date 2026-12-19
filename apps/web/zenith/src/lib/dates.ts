/**
 * Calendar dates as the API sends them: `YYYY-MM-DD`, no time, no zone.
 * The calendar widget works in local `Date`s, so the two conversions here are
 * the only place a `Date` and an ISO date meet. Pure, apart from `todayIso`.
 */

const DAY_MS = 86_400_000

/** Today as the server counts it: the UTC date. */
export function todayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10)
}

/** The ISO date shown on a local `Date`'s calendar square. */
export function toIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

/** Local midnight on an ISO date, for handing to the calendar. */
export function fromIso(iso: string): Date {
  const [year = 1970, month = 1, day = 1] = iso.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** True for a real `YYYY-MM-DD` day. */
export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const ms = Date.parse(`${value}T00:00:00Z`)
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === value
}

const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)

export function addDays(iso: string, days: number): string {
  return new Date(utc(iso) + days * DAY_MS).toISOString().slice(0, 10)
}

/** Nights between check-in and check-out; negative when they are the wrong way round. */
export function nightsBetween(checkIn: string, checkOut: string): number {
  return Math.round((utc(checkOut) - utc(checkIn)) / DAY_MS)
}

/** Every night of a stay: check-in up to, not including, check-out. */
export function nightsOf(checkIn: string, checkOut: string): Array<string> {
  return Array.from({ length: Math.max(0, nightsBetween(checkIn, checkOut)) }, (_, i) => addDays(checkIn, i))
}

const DAY = new Intl.DateTimeFormat('en-AU', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })
const DAY_YEAR = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const SHORT = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** "Tue 10 Mar" */
export const formatDay = (iso: string): string => DAY.format(utc(iso)).replace(',', '')
/** "10 Mar 2026" */
export const formatDayYear = (iso: string): string => DAY_YEAR.format(utc(iso))
/** "10 Mar – 13 Mar" */
export const formatRange = (checkIn: string, checkOut: string): string => `${SHORT.format(utc(checkIn))} – ${SHORT.format(utc(checkOut))}`
