import { cn } from '@nauilabs/ui/lib/utils'
import { useId } from 'react'

import { ridgePath, SCENE, shelterSpot, stars, type Terrain, trees } from '#lib/scene'

export interface SceneStay {
  readonly slug: string
  readonly kind: 'cabin' | 'dome' | 'tent' | 'observatory'
  readonly terrain: Terrain
  readonly bortle: number
}

/**
 * A stay, drawn. There are no photographs in Zenith: each stay's picture is
 * built from its own data (lib/scene.ts). Darker skies get more stars and a
 * Milky Way; the terrain sets the horizon; the kind of stay sets the shelter,
 * which always has one warm light on.
 *
 * Decorative: the stay's name sits beside it wherever it is used.
 */
export function StayScene({ stay, className }: { stay: SceneStay; className?: string }) {
  const id = useId()
  const sky = `${id}-sky`
  const band = `${id}-band`
  const blur = `${id}-blur`
  const glow = `${id}-glow`
  const spot = shelterSpot(stay.slug)

  return (
    <svg
      viewBox={`0 0 ${SCENE.width} ${SCENE.height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn('block size-full', className)}
    >
      <defs>
        <linearGradient id={sky} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:var(--sky-top)]" />
          <stop offset="0.62" className="[stop-color:var(--sky-low)]" />
          <stop offset="1" className="[stop-color:var(--sky-glow)]" />
        </linearGradient>
        <linearGradient id={band} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" className="[stop-color:var(--milky)]" stopOpacity="0" />
          <stop offset="0.5" className="[stop-color:var(--milky)]" stopOpacity="0.5" />
          <stop offset="1" className="[stop-color:var(--milky)]" stopOpacity="0" />
        </linearGradient>
        <filter id={blur} x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="14" />
        </filter>
        <radialGradient id={glow}>
          <stop offset="0" className="[stop-color:var(--lamp)]" stopOpacity="0.55" />
          <stop offset="1" className="[stop-color:var(--lamp)]" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width={SCENE.width} height={SCENE.height} fill={`url(#${sky})`} />

      {/* The Milky Way shows only where the sky is truly dark. */}
      {stay.bortle <= 2 && (
        <rect
          x="-60"
          y="40"
          width="520"
          height={stay.bortle === 1 ? 64 : 44}
          fill={`url(#${band})`}
          filter={`url(#${blur})`}
          transform="rotate(-24 200 90)"
        />
      )}

      {stars(stay.slug, stay.bortle).map((star, index) => (
        <circle
          // The stars of one stay never change order.
          // oxlint-disable-next-line react/no-array-index-key
          key={index}
          cx={star.x}
          cy={star.y}
          r={star.r}
          opacity={star.opacity}
          className={cn('fill-star', index % 11 === 0 && 'motion-safe:animate-twinkle')}
        />
      ))}

      <path d={ridgePath(stay.slug, stay.terrain, 0)} className="fill-ridge-far" />
      {stay.terrain === 'coast' && (
        <g>
          <rect x="0" y={SCENE.horizon + 4} width={SCENE.width} height={SCENE.height - SCENE.horizon} className="fill-sea" />
          {[14, 26, 40].map((offset) => (
            <path
              key={offset}
              d={`M${230 + offset} ${SCENE.horizon + offset}h${70 - offset}`}
              className="stroke-star"
              strokeWidth="1"
              strokeLinecap="round"
              opacity="0.22"
            />
          ))}
        </g>
      )}
      <path d={ridgePath(stay.slug, stay.terrain, 1)} className="fill-ridge-near" />
      <rect x="0" y={spot.y} width={SCENE.width} height={SCENE.height - spot.y} className="fill-ground" />

      {trees(stay.slug, stay.terrain).map((tree, index) => (
        <path
          // Two trees can share an x; like the stars, their order never changes.
          // oxlint-disable-next-line react/no-array-index-key
          key={index}
          d={`M${tree.x} ${spot.y + 2}l${-tree.height * 0.28} 0 ${tree.height * 0.28} ${-tree.height} ${tree.height * 0.28} ${tree.height}z`}
          className="fill-shelter"
        />
      ))}

      <circle cx={spot.x} cy={spot.y - 8} r="46" fill={`url(#${glow})`} />
      <g transform={`translate(${spot.x} ${spot.y})`}>
        <Shelter kind={stay.kind} />
      </g>
    </svg>
  )
}

/** The shelter, drawn around (0, 0) at the middle of its base. Dark, with one lit opening. */
function Shelter({ kind }: { kind: SceneStay['kind'] }) {
  if (kind === 'dome') {
    return (
      <>
        <path d="M-24 0a24 22 0 0 1 48 0z" className="fill-shelter" />
        <path d="M-24 0a24 22 0 0 1 48 0M-12 0c0-10 4-19 12-22M12 0c0-10-4-19-12-22M-21-10h42" className="stroke-lamp" strokeWidth="0.6" fill="none" opacity="0.35" />
        <path d="M-5 0v-9a5 5 0 0 1 10 0v9z" className="fill-lamp" />
      </>
    )
  }
  if (kind === 'tent') {
    return (
      <>
        <path d="M-24 0L0-26 24 0z" className="fill-shelter" />
        <path d="M-6 0L0-17 6 0z" className="fill-lamp" />
        <path d="M0-26v-5" className="stroke-shelter" strokeWidth="1.2" />
      </>
    )
  }
  if (kind === 'observatory') {
    return (
      <>
        <rect x="-17" y="-16" width="34" height="16" className="fill-shelter" />
        <path d="M-15-16a15 15 0 0 1 30 0z" className="fill-shelter" />
        <path d="M-2-30l5 0 2 14-5 0z" className="fill-lamp" opacity="0.85" />
        <rect x="-11" y="-9" width="6" height="9" className="fill-lamp" />
      </>
    )
  }
  return (
    <>
      <rect x="-20" y="-15" width="40" height="15" className="fill-shelter" />
      <path d="M-24-14L0-31 24-14z" className="fill-shelter" />
      <rect x="11" y="-36" width="4" height="12" className="fill-shelter" />
      <rect x="-13" y="-10" width="8" height="7" className="fill-lamp" />
      <rect x="4" y="-11" width="6" height="11" className="fill-lamp" opacity="0.8" />
    </>
  )
}
