import { cn } from '@nauilabs/ui/lib/utils'

/**
 * Orbit's mark: a planet with a bronze moon on a tilted orbit, beside the
 * wordmark. The glyph is decorative; the word carries the name.
 */
export function OrbitMark({
  className,
  wordmarkClassName,
  byline = false,
}: {
  className?: string
  /** For places that sometimes show the glyph alone, where there is no room for the word. */
  wordmarkClassName?: string
  byline?: boolean
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-foreground', className)}>
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="size-7 shrink-0">
        <circle cx="16" cy="16" r="7" stroke="currentColor" strokeWidth="1.5" />
        <ellipse
          cx="16"
          cy="16"
          rx="14"
          ry="5.5"
          transform="rotate(-24 16 16)"
          className="stroke-bronze"
          strokeWidth="1.5"
        />
        <circle cx="27.2" cy="9.6" r="2.4" className="fill-bronze" />
      </svg>
      <span className={cn('flex flex-col', wordmarkClassName)}>
        <span className="font-display text-[1.3rem] leading-none font-semibold tracking-[-0.02em]">Orbit</span>
        {byline && (
          <span className="mt-1 font-mono text-[0.625rem] tracking-[0.12em] text-muted-foreground uppercase">
            by NauiLabs
          </span>
        )}
      </span>
    </span>
  )
}
