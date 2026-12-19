import { cn } from '@nauilabs/ui/lib/utils'

/** Constellation's mark: four stars joined into one figure. */
export function ConstellationMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-6', className)} fill="none">
      <path d="M4 17 9.5 6.5 16 12l4-7" className="stroke-primary/45" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="4" cy="17" r="2.2" className="fill-member-1" />
      <circle cx="9.5" cy="6.5" r="2.6" className="fill-primary" />
      <circle cx="16" cy="12" r="2.2" className="fill-member-2" />
      <circle cx="20" cy="5" r="1.8" className="fill-member-3" />
    </svg>
  )
}
