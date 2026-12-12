/** How a launch's author is shown: their display name, @handle and initials for the monogram. */
export interface AuthorLabel {
  readonly name: string
  readonly handle: string
  readonly initials: string
}

export function initialsOf(name: string): string {
  const parts = name.split(/[\s._-]+/).filter(Boolean)
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : name.slice(0, 2)
  return letters.toUpperCase()
}

/** A planet as a label. Works for a launch's `author` and for your own profile. */
export function planetLabel(planet: { readonly handle: string; readonly displayName: string }): AuthorLabel {
  return { name: planet.displayName, handle: `@${planet.handle}`, initials: initialsOf(planet.displayName) }
}

export function authorLabel(launch: { readonly author: { readonly handle: string; readonly displayName: string } }): AuthorLabel {
  return planetLabel(launch.author)
}
