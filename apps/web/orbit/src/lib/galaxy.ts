/**
 * The galaxy in the corner of the sky: where its stars are, and how they
 * look from where we stand. Pure maths, so the component (Galaxy) only
 * paints. The stars are placed in real space and then looked at from an
 * angle, which is what makes a still picture read as a thing with depth.
 *
 * Units: the disc lies in the x–z plane and has radius 1; y is its thickness.
 */

export interface GalaxyStar {
  readonly x: number
  readonly y: number
  readonly z: number
  /** Radius to draw it at, before distance shrinks it: 1 is an ordinary star. */
  readonly size: number
  /** How bright, above 0 and up to 1. */
  readonly alpha: number
  /** Warm white, or (when false) bronze. */
  readonly warm: boolean
}

/** Where the galaxy is seen from. */
export interface GalaxyView {
  /** How far the disc leans towards the eye, in radians: 0 is edge on, a quarter turn is face on. */
  readonly tilt: number
  /** A turn of the whole picture about the line of sight, in radians. */
  readonly roll: number
  /** How far away the eye is, in disc radii. Nearer exaggerates the depth. */
  readonly distance: number
}

/** A small seeded generator (mulberry32), so the galaxy is the same on every render and every visit. */
function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** How many times the arms wind round between the middle and the rim. */
const WINDS = 1.35
/** The thickest the disc is allowed to be, either side of its plane. */
const THICKNESS = 0.2

/**
 * `count` stars making a spiral galaxy: a crowded bulge in the middle, two
 * arms winding out from it, and a thin haze between the arms.
 */
export function galaxyStars(count: number, seed = 1): GalaxyStar[] {
  const random = seeded(seed)
  /** Roughly bell-shaped around 0, within 1.5 either way. */
  const spread = () => random() + random() + random() - 1.5

  return Array.from({ length: count }, () => {
    const kind = random()
    let r: number
    let angle: number
    let height: number
    if (kind < 0.24) {
      // The bulge: a ball of old stars, packed tighter the nearer the middle.
      r = random() ** 2.2 * 0.3
      angle = random() * 2 * Math.PI
      height = spread() * 0.09 * (1 - r / 0.3) + spread() * 0.015
    } else if (kind < 0.86) {
      // An arm: the further out, the further round, and the wider the arm has spread.
      r = 0.06 + 0.94 * random() ** 1.6
      angle = (random() < 0.5 ? 0 : Math.PI) + r * WINDS * 2 * Math.PI + (spread() * (0.16 + 0.1 * r)) / (0.35 + r)
      height = spread() * 0.022
    } else {
      // The haze between the arms.
      r = random() ** 0.9
      angle = random() * 2 * Math.PI
      height = spread() * 0.03
    }

    const brightness = random()
    return {
      x: r * Math.cos(angle),
      y: Math.max(-THICKNESS, Math.min(THICKNESS, height)),
      z: r * Math.sin(angle),
      // Most stars are faint and small; a few are near and bright.
      size: 0.45 + brightness ** 4 * 1.5,
      // The rim thins out into the dark.
      alpha: (0.14 + 0.86 * brightness ** 2.5) * (1 - 0.72 * r),
      // The middle is old and warm; the arms carry more bronze.
      warm: random() < 0.82 - 0.3 * r,
    }
  })
}

/**
 * Where a star lands on the picture: x to the right and y up, in disc radii
 * from the galaxy's centre, and how much distance has shrunk it (1 at the
 * centre's depth, less behind it, more in front).
 */
export function project(star: GalaxyStar, view: GalaxyView): { x: number; y: number; scale: number } {
  // Lean the disc about the x axis. Depth runs along z, away from the eye.
  const y = star.y * Math.cos(view.tilt) + star.z * Math.sin(view.tilt)
  const depth = -star.y * Math.sin(view.tilt) + star.z * Math.cos(view.tilt)
  const scale = view.distance / (view.distance + depth)
  const px = star.x * scale
  const py = y * scale
  return {
    x: px * Math.cos(view.roll) - py * Math.sin(view.roll),
    y: px * Math.sin(view.roll) + py * Math.cos(view.roll),
    scale,
  }
}
