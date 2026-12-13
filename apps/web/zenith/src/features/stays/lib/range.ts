import { addDays, nightsBetween, nightsOf } from '#lib/dates'

/** The longest stay and how far ahead the calendar opens; the server enforces the same. */
export const MAX_NIGHTS = 28
export const MAX_DAYS_AHEAD = 365

/** What the guest has picked so far. `checkOut` is the morning they leave. */
export interface StayRange {
  readonly checkIn?: string
  readonly checkOut?: string
}

export interface CalendarRules {
  readonly today: string
  /** Nights someone else holds or has booked. */
  readonly booked: ReadonlySet<string>
}

/** A stay from `checkIn` to `checkOut` is possible: in order, not too long, and every night free. */
export function rangeIsFree(checkIn: string, checkOut: string, { today, booked }: CalendarRules): boolean {
  const nights = nightsBetween(checkIn, checkOut)
  if (nights < 1 || nights > MAX_NIGHTS) return false
  if (checkIn < today || nightsBetween(today, checkOut) > MAX_DAYS_AHEAD) return false
  return nightsOf(checkIn, checkOut).every((night) => !booked.has(night))
}

/** A night you can arrive on: not past, not taken, and inside the booking window. */
export function canCheckIn(day: string, { today, booked }: CalendarRules): boolean {
  return day >= today && !booked.has(day) && nightsBetween(today, day) < MAX_DAYS_AHEAD
}

/**
 * Whether a day on the calendar can be pressed, given what is picked so far.
 *
 * With only a check-in picked, the question is "can I leave on this day?", and
 * a taken night can still be a check-out: you leave that morning, the next
 * guest arrives that afternoon. Otherwise the question is "can I arrive?".
 */
export function isSelectable(day: string, range: StayRange, rules: CalendarRules): boolean {
  if (range.checkIn !== undefined && range.checkOut === undefined && day > range.checkIn) {
    return rangeIsFree(range.checkIn, day, rules) || canCheckIn(day, rules)
  }
  return canCheckIn(day, rules)
}

/**
 * What the selection becomes when a day is pressed. The first press sets
 * check-in, the second sets check-out; a press that can't finish the stay
 * (earlier than check-in, or across a taken night) starts a new one there.
 */
export function nextRange(range: StayRange, day: string, rules: CalendarRules): StayRange {
  const choosingCheckOut = range.checkIn !== undefined && range.checkOut === undefined
  if (choosingCheckOut && day > range.checkIn! && rangeIsFree(range.checkIn!, day, rules)) {
    return { checkIn: range.checkIn, checkOut: day }
  }
  return canCheckIn(day, rules) ? { checkIn: day } : range
}

/** The range from the URL, kept only if it could still be booked. */
export function validRange(range: StayRange, rules: CalendarRules): StayRange {
  if (range.checkIn === undefined || range.checkOut === undefined) return {}
  return rangeIsFree(range.checkIn, range.checkOut, rules) ? range : {}
}

/** The last day the calendar shows. */
export const lastBookableDay = (today: string): string => addDays(today, MAX_DAYS_AHEAD)
