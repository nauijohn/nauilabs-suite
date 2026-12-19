/** How many colours planets' monograms come in (the `--planet-*` tokens in styles.css). */
export const PLANET_TONES = 6

/** How a planet is shown: display name, @handle, and the initials and colour of its monogram. */
export interface AuthorLabel {
  readonly name: string
  readonly handle: string
  readonly initials: string
  /** Which of the `PLANET_TONES` colours its monogram uses; the same every time. */
  readonly tone: number
}

/** A planet's monogram colour, from its handle (which never changes). */
export function toneOf(handle: string): number {
  let hash = 0
  for (const char of handle) hash = (Math.imul(hash, 31) + char.charCodeAt(0)) | 0
  return Math.abs(hash) % PLANET_TONES
}

/** Who echoed a launch, in words: the names shown, then how many more. */
export function echoedBy(names: ReadonlyArray<string>, total: number): string {
  if (names.length === 0) return ''
  const others = total - names.length
  const parts = others > 0 ? [...names, others === 1 ? '1 other' : `${others} others`] : [...names]
  const list = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
  return `Echoed by ${list}`
}

export function initialsOf(name: string): string {
  const parts = name.split(/[\s._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : name.slice(0, 2)
  return letters.toUpperCase()
}

/** A planet as a label. Works for the planet on a launch and for your own. */
export function planetLabel(planet: { readonly handle: string; readonly displayName: string }): AuthorLabel {
  return {
    name: planet.displayName,
    handle: `@${planet.handle}`,
    initials: initialsOf(planet.displayName),
    tone: toneOf(planet.handle),
  }
}

export function authorLabel(launch: { readonly planet: { readonly handle: string; readonly displayName: string } }): AuthorLabel {
  return planetLabel(launch.planet)
}
