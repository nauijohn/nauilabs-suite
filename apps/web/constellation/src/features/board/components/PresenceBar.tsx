import { Tooltip, TooltipContent, TooltipTrigger } from '@nauilabs/ui/components/tooltip'
import { cn } from '@nauilabs/ui/lib/utils'

import { MemberDot } from '#components/MemberDot'
import { listNames } from '#lib/members'
import { type Store, useStore } from '#lib/store'

import type { LiveStatus } from '../lib/live'
import { peopleHere, type Presence } from '../lib/presence'

const MOST_SHOWN = 5

/** Who is on the board right now, and whether this tab is still hearing from the server. */
export function PresenceBar({ presence, status, you }: { presence: Store<Presence>; status: LiveStatus; you: string }) {
  const people = useStore(presence, (state) => state.people)
  const here = peopleHere({ you: null, people, pointers: {}, holding: {} }, you)
  const names = here.map((person) => (person.userId === you ? 'You' : person.name))

  return (
    <div className="flex items-center gap-3">
      <ConnectionStatus status={status} />
      {here.length > 0 && (
        <ul aria-label={`On this board now: ${listNames(names)}`} className="flex -space-x-1.5">
          {here.slice(0, MOST_SHOWN).map((person) => (
            <li key={person.userId}>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-label={person.userId === you ? `${person.name} (you)` : person.name}
                      className="block cursor-default rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                    />
                  }
                >
                  <MemberDot name={person.name} colour={person.colour} />
                </TooltipTrigger>
                <TooltipContent>{person.userId === you ? `${person.name} (you)` : person.name}</TooltipContent>
              </Tooltip>
            </li>
          ))}
          {here.length > MOST_SHOWN && (
            <li className="inline-flex size-7 items-center justify-center rounded-full bg-muted text-[0.6875rem] font-semibold ring-2 ring-background">
              +{here.length - MOST_SHOWN}
            </li>
          )}
        </ul>
      )}
    </div>
  )
}

function ConnectionStatus({ status }: { status: LiveStatus }) {
  const live = status === 'live'
  return (
    <output className="flex items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn('size-2 rounded-full', live ? 'bg-good' : 'bg-warn motion-safe:animate-pulse')} />
      {live ? 'Live' : status === 'connecting' ? 'Connecting…' : 'Reconnecting…'}
    </output>
  )
}
