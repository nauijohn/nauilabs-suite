import type { InvalidDatesReason } from "./bookings/contracts/errors.ts"

/**
 * Calendar-date arithmetic for stays. A date is `YYYY-MM-DD` with no time or
 * zone; a "day number" is whole days since 1970-01-01, so nights can be
 * counted and compared as plain integers. Pure: no clock, no I/O.
 */

const DAY_MS = 86_400_000

/** The longest stay, and how far ahead the calendar is open. */
export const MAX_NIGHTS = 28
export const MAX_DAYS_AHEAD = 365

/** The day number of an ISO date, or null when it isn't a real day (2026-02-31). */
export const dayNumber = (iso: string): number | null => {
  const ms = Date.parse(`${iso}T00:00:00Z`)
  if (Number.isNaN(ms)) return null
  // Date.parse rolls 02-31 over to March; a real day survives the round trip.
  return new Date(ms).toISOString().slice(0, 10) === iso ? ms / DAY_MS : null
}

export const isoOfDay = (day: number): string => new Date(day * DAY_MS).toISOString().slice(0, 10)

/** The UTC calendar date at an instant. */
export const isoDateAt = (epochMillis: number): string => new Date(epochMillis).toISOString().slice(0, 10)

/** Every night of a stay: check-in up to, not including, check-out. */
export const nightsOf = (checkIn: string, checkOut: string): ReadonlyArray<string> => {
  const from = dayNumber(checkIn)
  const to = dayNumber(checkOut)
  if (from === null || to === null) return []
  return Array.from({ length: Math.max(0, to - from) }, (_, i) => isoOfDay(from + i))
}

/** Whole days from `today` until `date`; negative once it has passed. */
export const daysUntil = (date: string, today: string): number => (dayNumber(date) ?? 0) - (dayNumber(today) ?? 0)

/**
 * Whether a stay from `checkIn` to `checkOut` can be asked for at all, before
 * anyone looks at what's taken: how many nights it is, or why not.
 */
export const checkRange = (
  checkIn: string,
  checkOut: string,
  today: string,
): { readonly ok: true; readonly nights: number } | { readonly ok: false; readonly reason: InvalidDatesReason } => {
  const from = dayNumber(checkIn)
  const to = dayNumber(checkOut)
  const now = dayNumber(today)
  if (from === null || to === null || now === null) return { ok: false, reason: "not-a-date" }
  if (to <= from) return { ok: false, reason: "out-before-in" }
  if (from < now) return { ok: false, reason: "in-the-past" }
  if (to - from > MAX_NIGHTS) return { ok: false, reason: "too-long" }
  if (to - now > MAX_DAYS_AHEAD) return { ok: false, reason: "too-far-ahead" }
  return { ok: true, nights: to - from }
}
