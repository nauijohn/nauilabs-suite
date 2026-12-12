import { Button } from '@nauilabs/ui/components/button'

import type { Launch } from '#services/launches.service'

import { relativeTime } from '#lib/relative-time'
import { excerpt } from '../lib/map'

/** How much of a launch the map previews before you open it. */
const PEEK_LENGTH = 180

const counted = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

/** What the map shows when you point at a launch: how it starts, its age and its counts. */
export function LaunchPeek({ launch, now, onOpen }: { launch: Launch; now: number; onOpen: () => void }) {
  return (
    <div data-launch-peek="" className="grid gap-2.5">
      <p className="text-sm wrap-anywhere">{excerpt(launch.content, PEEK_LENGTH)}</p>
      <p className="font-mono text-xs text-muted-foreground">
        {relativeTime(launch.createdAt, now)} · {counted(launch.resonances, 'resonance', 'resonances')} ·{' '}
        {counted(launch.echoes, 'echo', 'echoes')}
      </p>
      <Button variant="outline" size="sm" className="w-fit" onClick={onOpen}>
        Open conversation
      </Button>
    </div>
  )
}
