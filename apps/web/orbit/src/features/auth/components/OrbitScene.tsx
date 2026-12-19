/**
 * How Orbit works, drawn: you are the planet, the people who follow you circle
 * it as satellites, and each launch leaves the planet and drifts outward past
 * rings that mark its age in days. The motion is sped up (a real launch takes
 * a week to reach the outer ring) and stops for reduced-motion, where every
 * piece rests in a readable place instead.
 *
 * The viewBox is centred on the planet, so CSS rotations and translations on
 * the animated groups turn and travel around it without any origin maths.
 */

/** Rings a launch crosses as it ages: radius in view units, and its label. */
const DAY_RINGS = [
  { r: 72, label: '1 day' },
  { r: 122, label: '3 days' },
  { r: 172, label: '7 days' },
] as const

/**
 * Satellites: each rides a tilted ellipse, drawn as a circle squashed by
 * SQUASH. `spin` turns the satellite around the planet; `counter` turns the dot
 * the opposite way at the same speed, so it stays upright in the squashed
 * frame and can be un-squashed back to a true circle. Class strings are
 * written out whole so Tailwind can see them.
 */
const SQUASH = 0.42
const TILT = -24
const FAST = 'motion-safe:animate-orbit motion-safe:[animation-duration:22s]'
const MID = 'motion-safe:animate-orbit motion-safe:[animation-duration:38s]'
const SLOW = 'motion-safe:animate-orbit motion-safe:[animation-duration:64s]'
const REVERSE = 'motion-safe:[animation-direction:reverse]'
const SATELLITES = [
  { r: 52, size: 4, start: 40, spin: FAST, counter: `${FAST} ${REVERSE}` },
  { r: 96, size: 5.5, start: 160, spin: `${MID} ${REVERSE}`, counter: MID },
  { r: 96, size: 3, start: 300, spin: `${MID} ${REVERSE}`, counter: MID },
  { r: 146, size: 4.5, start: 220, spin: SLOW, counter: `${SLOW} ${REVERSE}` },
  { r: 146, size: 3, start: 75, spin: SLOW, counter: `${SLOW} ${REVERSE}` },
] as const

/** Launches: the direction each leaves in, when it sets off, and where it rests without motion. */
const LAUNCHES = [
  { angle: -8, motion: 'motion-safe:animate-launch motion-reduce:translate-x-[58px]' },
  { angle: 52, motion: 'motion-safe:animate-launch motion-safe:[animation-delay:-4s] motion-reduce:translate-x-[150px]' },
  { angle: 118, motion: 'motion-safe:animate-launch motion-safe:[animation-delay:-8s] motion-reduce:translate-x-[100px]' },
  { angle: 171, motion: 'motion-safe:animate-launch motion-safe:[animation-delay:-2s] motion-reduce:translate-x-[176px]' },
  { angle: 228, motion: 'motion-safe:animate-launch motion-safe:[animation-delay:-6s] motion-reduce:translate-x-[84px]' },
  { angle: 305, motion: 'motion-safe:animate-launch motion-safe:[animation-delay:-10s] motion-reduce:translate-x-[132px]' },
] as const

const STARS = [
  [-170, -150, 1], [-120, -182, 0.7], [-40, -160, 0.8], [60, -178, 1.1], [150, -140, 0.7], [182, -60, 0.9],
  [176, 70, 0.7], [128, 168, 1], [30, 184, 0.7], [-84, 170, 0.9], [-166, 120, 0.7], [-186, 10, 1],
  [-140, -60, 0.6], [100, -84, 0.6], [-58, 96, 0.6], [86, 110, 0.6],
] as const

export function OrbitScene({ className }: { className?: string }) {
  return (
    <svg
      viewBox="-200 -200 400 400"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="A planet labelled You at the centre. Satellites, the people who follow you, circle it on tilted orbits. Launches leave the planet and drift outward past rings marked 1 day, 3 days and 7 days."
      className={className}
    >
      <defs>
        <radialGradient id="orbit-scene-planet" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="rgb(247 241 233)" />
          <stop offset="55%" stopColor="rgb(214 200 180)" />
          <stop offset="100%" stopColor="rgb(120 102 80)" />
        </radialGradient>
        <radialGradient id="orbit-scene-glow">
          <stop offset="0%" stopColor="rgb(184 152 114 / 0.28)" />
          <stop offset="100%" stopColor="rgb(184 152 114 / 0)" />
        </radialGradient>
        <linearGradient id="orbit-scene-trail" x1="0" x2="1">
          <stop offset="0%" stopColor="rgb(247 241 233 / 0)" />
          <stop offset="100%" stopColor="rgb(247 241 233 / 0.7)" />
        </linearGradient>
      </defs>

      {STARS.map(([x, y, r]) => (
        <circle key={`${x},${y}`} cx={x} cy={y} r={r} className="fill-foreground/40" />
      ))}
      <circle r="120" fill="url(#orbit-scene-glow)" />

      {/* Day rings: how far a launch has travelled. */}
      {DAY_RINGS.map(({ r, label }) => (
        <g key={r}>
          <circle r={r} fill="none" strokeDasharray="2 5" className="stroke-foreground/20" />
          {/* Lower right of the ring, clear of the copy in the page's left corners. */}
          <text
            x={r * 0.74 + 5}
            y={r * 0.74 + 5}
            className="fill-muted-foreground font-mono text-[5.5px] tracking-[0.1em] uppercase"
          >
            {label}
          </text>
        </g>
      ))}

      {/* Satellites: followers, on tilted orbits like the mark's. */}
      {[52, 96, 146].map((r) => (
        <ellipse key={r} rx={r} ry={r * SQUASH} transform={`rotate(${TILT})`} fill="none" className="stroke-bronze/45" />
      ))}
      {SATELLITES.map(({ r, size, start, spin, counter }) => (
        <g key={`${r}-${start}`} transform={`rotate(${TILT}) scale(1 ${SQUASH})`}>
          <g className={spin}>
            <g transform={`rotate(${start}) translate(${r} 0) rotate(${-start})`}>
              <g className={counter}>
                <g transform={`scale(1 ${1 / SQUASH})`}>
                  <circle r={size} className="fill-bronze" />
                  <circle r={size + 3} fill="none" className="stroke-bronze/30" />
                </g>
              </g>
            </g>
          </g>
        </g>
      ))}

      {/* Launches: thoughts leaving the planet. */}
      {LAUNCHES.map(({ angle, motion }) => (
        <g key={angle} transform={`rotate(${angle})`}>
          <g className={motion}>
            <line x1="-16" x2="0" stroke="url(#orbit-scene-trail)" strokeWidth="1.5" strokeLinecap="round" />
            <circle r="2.2" className="fill-foreground" />
          </g>
        </g>
      ))}

      {/* You. */}
      <circle r="24" fill="url(#orbit-scene-planet)" />
      <text y="3.5" textAnchor="middle" className="fill-espresso font-mono text-[10px] font-medium tracking-[0.1em]">
        YOU
      </text>
    </svg>
  )
}
