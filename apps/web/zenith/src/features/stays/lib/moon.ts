/**
 * The moon's phase on a night, to a day or so: enough to tell a dark night
 * from a bright one. It counts synodic months (new moon to new moon) from a
 * known new moon; the real orbit wobbles by up to half a day around that.
 */

const SYNODIC_DAYS = 29.530588853
/** A new moon: 6 January 2000, 18:14 UTC. */
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14)
const DAY_MS = 86_400_000

export type MoonPhaseName =
  | 'New moon'
  | 'Waxing crescent'
  | 'First quarter'
  | 'Waxing gibbous'
  | 'Full moon'
  | 'Waning gibbous'
  | 'Last quarter'
  | 'Waning crescent'

export interface Moon {
  /** 0 at new moon, 0.5 at full, back towards 1. */
  readonly phase: number
  /** How much of the disc is lit, 0 to 1. */
  readonly illumination: number
  readonly name: MoonPhaseName
}

const NAMES: ReadonlyArray<MoonPhaseName> = [
  'New moon',
  'Waxing crescent',
  'First quarter',
  'Waxing gibbous',
  'Full moon',
  'Waning gibbous',
  'Last quarter',
  'Waning crescent',
]

/** The moon at an instant. */
export function moonAt(epochMillis: number): Moon {
  const cycles = (epochMillis - KNOWN_NEW_MOON) / DAY_MS / SYNODIC_DAYS
  const phase = cycles - Math.floor(cycles)
  const illumination = (1 - Math.cos(2 * Math.PI * phase)) / 2
  // Eight equal slices of the cycle, centred on the four named points.
  const name = NAMES[Math.floor(phase * 8 + 0.5) % 8] ?? 'New moon'
  return { phase, illumination, name }
}

/** The moon on the night that starts on an ISO date (taken at midnight UTC as that night ends). */
export function moonOn(isoDate: string): Moon {
  return moonAt(Date.parse(`${isoDate}T00:00:00Z`) + DAY_MS)
}

export type SkyVerdict = 'dark' | 'mixed' | 'bright'

/**
 * How much the moon gets in the way across a stay: the average of how lit it
 * is each night. Under a quarter lit is a dark sky all night for practical
 * purposes; over 60% washes out the Milky Way.
 */
export function moonlightOver(nights: ReadonlyArray<string>): { readonly average: number; readonly verdict: SkyVerdict } {
  if (nights.length === 0) return { average: 0, verdict: 'dark' }
  const average = nights.reduce((sum, night) => sum + moonOn(night).illumination, 0) / nights.length
  return { average, verdict: average < 0.25 ? 'dark' : average <= 0.6 ? 'mixed' : 'bright' }
}

export const VERDICT_WORDS: Record<SkyVerdict, { readonly title: string; readonly detail: string }> = {
  dark: { title: 'Dark moon', detail: 'Little or no moonlight on these nights. The best time for the Milky Way.' },
  mixed: { title: 'Some moonlight', detail: 'The moon is up for part of these nights. Bright stars and planets are still easy.' },
  bright: { title: 'Bright moon', detail: 'The moon will wash out the faint sky on these nights. Lovely light, fewer stars.' },
}
