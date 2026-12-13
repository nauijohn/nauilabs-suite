import { isIsoDate } from './dates'

/** What the guest has chosen so far, carried in the URL from the search to the stay and through sign-in. */
export interface StaySearch {
  checkIn?: string
  checkOut?: string
  guests?: number
}

export interface BrowseSearch extends StaySearch {
  q?: string
}

const MAX_GUESTS = 16

/**
 * Reads the choices out of a URL's search. Anything malformed is dropped
 * rather than refused: a half-broken link still opens the page. Dates come as
 * a pair, in order, or not at all.
 */
export function parseStaySearch(raw: Record<string, unknown>): StaySearch {
  const guests = Number(raw.guests)
  const dated = isIsoDate(raw.checkIn) && isIsoDate(raw.checkOut) && raw.checkIn < raw.checkOut
  return {
    checkIn: dated ? (raw.checkIn as string) : undefined,
    checkOut: dated ? (raw.checkOut as string) : undefined,
    guests: Number.isInteger(guests) && guests >= 1 && guests <= MAX_GUESTS ? guests : undefined,
  }
}

export function parseBrowseSearch(raw: Record<string, unknown>): BrowseSearch {
  const q = typeof raw.q === 'string' ? raw.q.trim().slice(0, 60) : ''
  return { ...parseStaySearch(raw), q: q === '' ? undefined : q }
}
