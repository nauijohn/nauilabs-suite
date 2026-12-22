/**
 * What a building's year means here.
 *
 * The city's years before 2002 mostly come from tax records and are rough:
 * half of Manhattan's fall on a multiple of five, and 1900, 1910 and 1920
 * alone hold a third of the island. So the animation spreads those out, and
 * everything that states a fact (the card, the counts) uses the recorded year.
 */

/** Years from this one on were recorded as buildings went up, and are trusted to within a year. */
export const RELIABLE_FROM = 2002;

/** The bands buildings are coloured by, oldest first. `from` is the first year of the band. */
export const ERAS = [
  { id: 0, from: 0, label: 'Before 1850' },
  { id: 1, from: 1850, label: '1850–1899' },
  { id: 2, from: 1900, label: '1900–1919' },
  { id: 3, from: 1920, label: '1920–1945' },
  { id: 4, from: 1946, label: '1946–1979' },
  { id: 5, from: 1980, label: '1980–1999' },
  { id: 6, from: 2000, label: '2000–today' },
] as const;

/** The band for buildings with no recorded year. */
export const UNKNOWN_ERA = ERAS.length;

export function eraOf(year: number): number {
  if (year === 0) return UNKNOWN_ERA;
  let era = 0;
  for (const band of ERAS) if (year >= band.from) era = band.id;
  return era;
}

/** Whether a recorded year should read "approx.". */
export function isApproximate(year: number): boolean {
  return year > 0 && year < RELIABLE_FROM;
}

/**
 * The year a building rises in the animation.
 *
 * A rounded old year is spread over the ten years around it (five before to
 * four after), chosen by the building's number so it is the same on every
 * visit. Named buildings keep their recorded year: a landmark should not turn
 * up early. A building with no year waits for the present, the only moment it
 * is known to stand.
 */
export function animationYear(
  building: { year: number; named: boolean; bin: number },
  bounds: { firstYear: number; lastYear: number },
): number {
  const { year } = building;
  if (year === 0) return bounds.lastYear;
  if (year >= RELIABLE_FROM || year % 5 !== 0 || building.named) return year;
  const scattered = (Math.imul(building.bin, 0x9e3779b1) >>> 16) % 10;
  return Math.min(bounds.lastYear, Math.max(bounds.firstYear, year - 5 + scattered));
}
