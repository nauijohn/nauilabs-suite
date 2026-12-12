/** A planet's follow counts in words: "12 satellites · orbiting 30". */
export function orbitCounts(planet: { readonly satellites: number; readonly orbiting: number }): string {
  const satellites = `${planet.satellites} ${planet.satellites === 1 ? 'satellite' : 'satellites'}`
  return `${satellites} · orbiting ${planet.orbiting}`
}

/**
 * The Orbit button's words: `text` on screen, and `name` for screen readers,
 * which says whose orbit so a list of results isn't twenty identical buttons.
 * The name starts with the words on screen, so voice control ("click Leave
 * orbit") still finds it.
 */
export function orbitLabel(planet: { readonly orbitedByMe: boolean; readonly displayName: string }) {
  return planet.orbitedByMe
    ? { text: 'Leave orbit', name: `Leave orbit of ${planet.displayName}` }
    : { text: 'Orbit', name: `Orbit ${planet.displayName}` }
}
