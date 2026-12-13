import { cn } from '@nauilabs/ui/lib/utils'

/**
 * The lit part of the moon's disc as an SVG path, for a disc of radius `r`
 * centred on (r, r). The outer edge is half the circle; the inner edge (the
 * terminator) is an ellipse that flattens to a line at the quarters.
 */
function litPath(phase: number, r: number): string {
  const waxing = phase <= 0.5
  // 1 at new, 0 at a quarter, -1 at full: how far the terminator bulges.
  const bulge = Math.cos(2 * Math.PI * phase)
  const rx = (Math.abs(bulge) * r).toFixed(2)
  const outer = waxing ? 1 : 0
  const inner = bulge > 0 ? (waxing ? 0 : 1) : waxing ? 1 : 0
  return `M${r} 0A${r} ${r} 0 0 ${outer} ${r} ${2 * r}A${rx} ${r} 0 0 ${inner} ${r} 0Z`
}

/** A small moon showing its phase (0 new, 0.5 full). Decorative: say the phase in words beside it. */
export function MoonGlyph({ phase, className }: { phase: number; className?: string }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true" className={cn('size-3', className)}>
      <circle cx="10" cy="10" r="10" className="fill-foreground/15" />
      <path d={litPath(phase, 10)} className="fill-star" />
    </svg>
  )
}
