import { cn } from '@nauilabs/ui/lib/utils'

/** A person's initials in a brass-hairlined circle: Orbit's avatar until photos exist. */
export function Monogram({ initials, size = 'md', className }: { initials: string; size?: 'sm' | 'md'; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'grid shrink-0 place-items-center rounded-full bg-accent font-mono text-accent-foreground ring-1 ring-bronze/40',
        size === 'sm' ? 'size-7 text-[0.625rem]' : 'size-10 text-xs',
        className,
      )}
    >
      {initials}
    </span>
  )
}
