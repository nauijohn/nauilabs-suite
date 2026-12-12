import { Button } from '@nauilabs/ui/components/button'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'
import { WavesIcon } from 'lucide-react'

import { type Launch, resonate, unresonate } from '#services/launches.service'

/**
 * Resonate, as waves and a count. The name stays "Resonate, N so far" (or
 * "Resonate with June Park’s echo, N so far");
 * `aria-pressed` says whether you are. Pressed, the waves turn bronze.
 *
 * `layout="rail"` stacks the waves over a larger count, for the column down
 * the side of a launch in Explore's feed.
 */
export function ResonateButton({
  launch,
  size = 'md',
  layout = 'row',
  subject,
  onOutcome,
}: {
  launch: Launch
  /** What it resonates with, for screen readers ("June Park’s echo"), where nearby text doesn't say. */
  subject?: string
  size?: 'sm' | 'md'
  layout?: 'row' | 'rail'
  /** Told the error when a toggle fails, and null when one goes through. */
  onOutcome?: (error: Error | null) => void
}) {
  const like = useMutation(resonate())
  const unlike = useMutation(unresonate())
  const pending = like.isPending || unlike.isPending
  return (
    <Button
      variant="ghost"
      aria-pressed={launch.resonatedByMe}
      aria-label={`${subject ? `Resonate with ${subject}` : 'Resonate'}, ${launch.resonances} so far`}
      disabled={pending}
      onClick={() => (launch.resonatedByMe ? unlike : like).mutate(launch.id, { onError: (e) => onOutcome?.(e), onSuccess: () => onOutcome?.(null) })}
      className={cn(
        'gap-1.5 font-mono text-muted-foreground tabular-nums hover:bg-glass-hover hover:text-foreground aria-pressed:text-bronze dark:hover:bg-glass-hover',
        layout === 'rail'
          ? 'h-auto min-h-14 min-w-11 flex-col gap-1 px-1.5 py-2 text-base font-semibold text-foreground'
          : size === 'sm'
            ? '-ml-2 h-8 px-2 text-xs'
            : '-ml-2 h-11 px-2.5 text-sm',
      )}
    >
      <WavesIcon
        aria-hidden="true"
        className={cn(size === 'sm' ? 'size-4' : 'size-5', launch.resonatedByMe && 'stroke-[2.5]')}
      />
      {launch.resonances}
    </Button>
  )
}
