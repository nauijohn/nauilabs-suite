import { launchAngle } from './map'

/**
 * The Field map lifted into space. `lib/map.ts` still decides how far out
 * things sit and which way they face; this turns those flat distances and
 * angles into points around the planet. Pure maths, so the scene only draws.
 *
 * World units: the planet's radius is 1. y is up; the age rings lie in the
 * x–z plane.
 */

/** One flat-map view unit in world units (the flat planet's radius is 24). */
export const WORLD = 1 / 24

/**
 * The hue of each planet tone, the same six as the `--planet-*` tokens in
 * styles.css. A shader needs numbers, not CSS variables, so they are repeated
 * here; map3d.spec.ts fails if the two drift apart.
 */
export const TONE_HUES = [72, 30, 150, 230, 305, 190] as const

export type Vec3 = readonly [x: number, y: number, z: number]

/**
 * A colour written the way styles.css writes it (OKLCH: lightness 0 to 1,
 * chroma, hue in degrees) as linear red, green and blue: what a shader adds
 * and multiplies. The hue numbers in the stylesheet only mean the same colour
 * here if they go through this; fed to HSL, 72 is a yellow-green, not bronze.
 * Anything a screen can't show is clipped at zero.
 */
export function oklch(lightness: number, chroma: number, hue: number): Vec3 {
  const a = chroma * Math.cos((hue * Math.PI) / 180)
  const b = chroma * Math.sin((hue * Math.PI) / 180)
  // OKLab to the eye's three cone responses, cubed, then to linear sRGB (Björn Ottosson's matrices).
  const long = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const medium = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const short = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    Math.max(0, 4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short),
    Math.max(0, -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short),
    Math.max(0, -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short),
  ]
}

export interface Orbit3D {
  /** Distance from the planet's centre. */
  readonly r: number
  /** How far the orbit leans out of the plane, in radians. */
  readonly incline: number
  /** Which way the lean faces, in radians round the planet's axis. */
  readonly node: number
  /** Seconds for one lap. */
  readonly period: number
  readonly direction: 1 | -1
}

/** The three satellite orbits: the flat map's radii and lap times, each leaning its own way. */
export const ORBITS_3D: readonly [Orbit3D, Orbit3D, Orbit3D] = [
  { r: 58 * WORLD, incline: 0.16, node: 0.4, period: 44, direction: 1 },
  { r: 102 * WORLD, incline: -0.3, node: 2.1, period: 72, direction: -1 },
  { r: 148 * WORLD, incline: 0.22, node: 4, period: 110, direction: 1 },
]

/** The point on an orbit at an angle round it (radians). */
export function orbitPoint(orbit: 0 | 1 | 2, angle: number): Vec3 {
  const { r, incline, node } = ORBITS_3D[orbit]
  const x = r * Math.cos(angle)
  const flatZ = r * Math.sin(angle)
  // Lean the circle about the x axis, then swing the lean round the planet's axis.
  const y = -flatZ * Math.sin(incline)
  const z = flatZ * Math.cos(incline)
  return [x * Math.cos(node) + z * Math.sin(node), y, -x * Math.sin(node) + z * Math.cos(node)]
}

/** Where a satellite is, `seconds` of motion after the map opened. */
export function satellitePoint(orbit: 0 | 1 | 2, startDegrees: number, seconds: number): Vec3 {
  const { period, direction } = ORBITS_3D[orbit]
  return orbitPoint(orbit, (startDegrees * Math.PI) / 180 + (direction * 2 * Math.PI * seconds) / period)
}

/** A second, unrelated hash of an id (FNV-1a), so height and direction don't move together. */
function hash(text: string): number {
  let value = 0x811c9dc5
  for (const char of text) value = Math.imul(value ^ char.charCodeAt(0), 0x01000193)
  return value >>> 0
}

/** How far above or below the plane a launch travels, in degrees: within 20 either way, fixed by its id. */
export function launchElevation(id: string): number {
  return (hash(id) % 4001) / 100 - 20
}

/** Where a launch sits: `r` is its flat-map distance (`launchRadius`), in view units. */
export function launchPoint(id: string, r: number): Vec3 {
  const azimuth = (launchAngle(id) * Math.PI) / 180
  const elevation = (launchElevation(id) * Math.PI) / 180
  const distance = r * WORLD
  return [
    distance * Math.cos(elevation) * Math.cos(azimuth),
    distance * Math.sin(elevation),
    distance * Math.cos(elevation) * Math.sin(azimuth),
  ]
}

/** A number from 0 up to (not including) 1 for a handle: what makes each planet's surface its own. */
export function seedOf(handle: string): number {
  return hash(handle) / 2 ** 32
}
