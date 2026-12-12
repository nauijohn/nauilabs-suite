import { Button } from '@nauilabs/ui/components/button'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'

import { leaveOrbit, orbitPlanet, type Planet } from '#services/planets.service'

import { orbitLabel } from '../lib/orbit-words'

/**
 * Orbit / Leave orbit. Shows the server's answer as soon as it arrives (the
 * service swaps it into every cache), and says plainly when it didn't work.
 */
export function OrbitButton({ planet, className }: { planet: Planet; className?: string }) {
  const orbit = useMutation(orbitPlanet())
  const leave = useMutation(leaveOrbit())
  const pending = orbit.isPending || leave.isPending
  const failed = orbit.isError || leave.isError
  const label = orbitLabel(planet)

  return (
    <span className={cn('grid justify-items-end gap-1', className)}>
      <Button
        variant={planet.orbitedByMe ? 'outline' : 'default'}
        size="sm"
        aria-label={label.name}
        disabled={pending}
        onClick={() => {
          orbit.reset()
          leave.reset()
          if (planet.orbitedByMe) leave.mutate(planet.handle)
          else orbit.mutate(planet.handle)
        }}
      >
        {label.text}
      </Button>
      {failed && (
        <span role="alert" className="text-xs text-destructive">
          That didn’t go through. Try again.
        </span>
      )}
    </span>
  )
}
