import { cn } from '@nauilabs/ui/lib/utils'

import { memberFill } from '#lib/members'
import { type Store, useStore } from '#lib/store'

import { otherPointers, type Presence } from '../lib/presence'

/**
 * Everyone else's pointer, drawn over the board. It is an SVG so that each
 * pointer's place is an attribute, and it reads only the pointers from the
 * presence store, so a moving pointer redraws nothing else.
 */
export function CursorLayer({ presence }: { presence: Store<Presence> }) {
  // Both parts keep their identity until they change, so this runs only for pointers and people.
  const pointers = useStore(presence, (state) => state.pointers)
  const people = useStore(presence, (state) => state.people)
  const you = useStore(presence, (state) => state.you)
  const shown = otherPointers({ you, people, pointers, holding: {} })

  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 size-full overflow-visible">
      {shown.map(({ person, x, y }) => (
        <g
          key={person.connectionId}
          transform={`translate(${Math.round(x)} ${Math.round(y)})`}
          className="motion-safe:transition-transform motion-safe:duration-100 motion-safe:ease-linear"
        >
          <path d="M0 0v15l4.2-3.6 2.9 6.4 2.6-1.2-2.9-6.3H13z" className={cn('stroke-white', memberFill(person.colour))} strokeWidth="1.2" />
          <rect x="11" y="16" rx="5" height="18" width={person.name.length * 6.4 + 14} className={memberFill(person.colour)} />
          <text x="18" y="28.5" className="fill-white font-sans text-[11px] font-medium">
            {person.name}
          </text>
        </g>
      ))}
    </svg>
  )
}
