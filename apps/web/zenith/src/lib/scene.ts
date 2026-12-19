/**
 * The geometry behind a drawn stay (StayScene): where the stars sit and how
 * the horizon runs. Everything comes from the stay's slug, so a stay always
 * looks the same and no two look alike. Pure: numbers in, numbers out.
 *
 * The canvas is 400 wide and 260 tall, with y growing downwards.
 */

export const SCENE = { width: 400, height: 260, horizon: 190 } as const

export type Terrain = 'alpine' | 'desert' | 'forest' | 'coast' | 'plains'

/** A small seeded generator (mulberry32): the same seed always gives the same run of numbers in [0, 1). */
export function seeded(seed: string): () => number {
  let state = 2166136261
  for (let i = 0; i < seed.length; i++) state = Math.imul(state ^ seed.charCodeAt(i), 16777619)
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface Star {
  readonly x: number
  readonly y: number
  readonly r: number
  readonly opacity: number
}

/** Darker skies show more stars: about 150 at Bortle 1, thinning to 45 by Bortle 4. */
export const starCount = (bortle: number): number => Math.max(45, 185 - bortle * 35)

export function stars(seed: string, bortle: number): Array<Star> {
  const random = seeded(`${seed}:stars`)
  const round = (value: number) => Math.round(value * 10) / 10
  return Array.from({ length: starCount(bortle) }, () => {
    const magnitude = random()
    return {
      x: round(random() * SCENE.width),
      // More of them high up; the air near the horizon hides the faint ones.
      y: round(random() ** 1.35 * (SCENE.horizon - 6)),
      r: round(0.35 + magnitude ** 4 * 1.25),
      opacity: round(0.35 + magnitude * 0.65),
    }
  })
}

/** How rugged each terrain's skyline is: how far it rises, and how jagged. */
const RIDGE: Record<Terrain, { readonly rise: number; readonly steps: number; readonly jag: number }> = {
  alpine: { rise: 78, steps: 9, jag: 1 },
  desert: { rise: 30, steps: 5, jag: 0.25 },
  forest: { rise: 40, steps: 7, jag: 0.5 },
  coast: { rise: 46, steps: 4, jag: 0.4 },
  plains: { rise: 10, steps: 6, jag: 0.2 },
}

/**
 * A skyline as an SVG path, closed along the bottom of the canvas. `depth` 0
 * is the far ridge (taller, hazier), 1 the near one. On the coast the land
 * falls away to the right, leaving room for the sea.
 */
export function ridgePath(seed: string, terrain: Terrain, depth: 0 | 1): string {
  const random = seeded(`${seed}:ridge:${depth}`)
  const { rise, steps, jag } = RIDGE[terrain]
  const base = SCENE.horizon + depth * 14
  const height = rise * (depth === 0 ? 1 : 0.55)
  const points: Array<[number, number]> = []
  for (let i = 0; i <= steps; i++) {
    const x = (i / steps) * SCENE.width
    const falloff = terrain === 'coast' ? Math.max(0, 1 - (i / steps) * 1.5) : 1
    const y = base - (0.25 + random() * 0.75) * height * falloff
    points.push([Math.round(x), Math.round(y)])
  }
  // Jagged terrain joins its points with straight lines; gentle terrain with curves.
  const [first = [0, base] as [number, number], ...rest] = points
  let d = `M0 ${SCENE.height} L${first[0]} ${first[1]}`
  let previous = first
  for (const point of rest) {
    if (jag >= 1) {
      d += ` L${point[0]} ${point[1]}`
    } else {
      const mid = Math.round((previous[0] + point[0]) / 2)
      d += ` C${mid} ${previous[1]} ${mid} ${point[1]} ${point[0]} ${point[1]}`
    }
    previous = point
  }
  return `${d} L${SCENE.width} ${SCENE.height} Z`
}

/** Where the shelter stands: left or right of centre, on the ground line. */
export function shelterSpot(seed: string): { readonly x: number; readonly y: number } {
  const random = seeded(`${seed}:shelter`)
  return { x: Math.round(110 + random() * 180), y: SCENE.horizon + 26 }
}

/** Pines along the near ridge, for forests (many) and plains (one or two). */
export function trees(seed: string, terrain: Terrain): Array<{ readonly x: number; readonly height: number }> {
  const count = terrain === 'forest' ? 14 : terrain === 'plains' ? 2 : terrain === 'alpine' ? 5 : 0
  const random = seeded(`${seed}:trees`)
  const spot = shelterSpot(seed)
  return Array.from({ length: count }, () => ({ x: Math.round(random() * SCENE.width), height: Math.round(16 + random() * 22) })).filter(
    (tree) => Math.abs(tree.x - spot.x) > 34,
  )
}
