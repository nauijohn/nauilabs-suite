import { cn } from '@nauilabs/ui/lib/utils'

/**
 * The sky behind the signed-in app: a still field of stars and a warm glow
 * low in the corner, where the galaxy sits (Galaxy, placed by AppShell). It
 * never moves, because people read over it, and it is decoration only, so it
 * is hidden from assistive tech.
 */

const WIDTH = 1600
const HEIGHT = 1000
const STAR_COUNT = 170

/** A small seeded generator (mulberry32), so the sky is the same on every render and every visit. */
function seeded(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const random = seeded(7)
const STARS = Array.from({ length: STAR_COUNT }, (_, id) => {
  const depth = random()
  return {
    id,
    x: Math.round(random() * WIDTH),
    y: Math.round(random() * HEIGHT),
    // Most stars are faint and small; a few are near and bright.
    r: Number((0.35 + depth ** 3 * 1.25).toFixed(2)),
    opacity: Number((0.18 + depth ** 2 * 0.6).toFixed(2)),
  }
})

export function StarField({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className={cn('pointer-events-none fixed inset-0 size-full bg-espresso', className)}
    >
      <defs>
        <radialGradient id="star-field-glow">
          <stop offset="0%" stopColor="rgb(184 152 114 / 0.2)" />
          <stop offset="100%" stopColor="rgb(184 152 114 / 0)" />
        </radialGradient>
        <radialGradient id="star-field-haze">
          <stop offset="0%" stopColor="rgb(247 241 233 / 0.07)" />
          <stop offset="100%" stopColor="rgb(247 241 233 / 0)" />
        </radialGradient>
      </defs>

      <ellipse cx="1300" cy="820" rx="720" ry="520" fill="url(#star-field-glow)" />
      <ellipse cx="620" cy="60" rx="640" ry="340" fill="url(#star-field-haze)" />

      {STARS.map((star) => (
        <circle key={star.id} cx={star.x} cy={star.y} r={star.r} fillOpacity={star.opacity} className="fill-foreground" />
      ))}
    </svg>
  )
}
