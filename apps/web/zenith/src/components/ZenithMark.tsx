import { cn } from '@nauilabs/ui/lib/utils'

/** Zenith's mark: a horizon, and one star straight overhead. */
export function ZenithMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={cn('size-6', className)} fill="none">
      <path d="M2 19c3.2-4.6 6.5-7 10-7s6.8 2.4 10 7" className="stroke-foreground" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M12 2.5l1.1 3.4 3.4 1.1-3.4 1.1L12 11.5l-1.1-3.4L7.5 7l3.4-1.1z" className="fill-lamp" />
    </svg>
  )
}
