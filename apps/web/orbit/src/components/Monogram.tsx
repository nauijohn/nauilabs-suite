import { cn } from '@nauilabs/ui/lib/utils'

/** Literal classes per tone, so Tailwind sees them all (tokens in styles.css). */
const TONES = [
  'bg-planet-0 text-planet-0-ink',
  'bg-planet-1 text-planet-1-ink',
  'bg-planet-2 text-planet-2-ink',
  'bg-planet-3 text-planet-3-ink',
  'bg-planet-4 text-planet-4-ink',
  'bg-planet-5 text-planet-5-ink',
] as const

const SIZES = {
  xs: 'size-7 text-[0.5625rem]',
  sm: 'size-8 text-[0.625rem]',
  md: 'size-10 text-xs',
  lg: 'size-16 text-base',
} as const

/**
 * A person's initials in a circle: Orbit's avatar until photos exist. With a
 * `tone` (from `planetLabel`) each planet keeps its own colour everywhere.
 */
export function Monogram({
  initials,
  tone,
  size = 'md',
  className,
}: {
  initials: string
  tone?: number
  size?: 'xs' | 'sm' | 'md' | 'lg'
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full font-mono font-semibold ring-1 ring-bronze/40',
        tone === undefined ? 'bg-accent text-accent-foreground' : TONES[tone % TONES.length],
        SIZES[size],
        className,
      )}
    >
      {initials}
    </span>
  )
}
