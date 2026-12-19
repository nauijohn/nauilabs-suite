import { cn } from '@nauilabs/ui/lib/utils'

import { initials, memberBackground } from '#lib/members'

/** A person as a coloured disc with their initials. The name is given to assistive tech by the caller. */
export function MemberDot({ name, colour, className }: { name: string; colour: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[0.6875rem] font-semibold text-white ring-2 ring-background',
        memberBackground(colour),
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}
