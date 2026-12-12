import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation } from '@tanstack/react-query'

import { authorLabel } from '#lib/author'
import { type Launch, resonate, unresonate } from '#services/launches.service'

import { viewAllEchoes } from '../lib/echoes'
import { ThreadLink } from './ThreadLink'

/**
 * The echoes shown under a launch in the Field: its most-resonated few, then a
 * link to the whole conversation when there are more. Rows keep their order
 * while you look; resonating only changes the count.
 */
export function EchoPreview({ launch }: { launch: Launch }) {
  const more = viewAllEchoes(launch.echoes, launch.topEchoes.length)
  if (launch.topEchoes.length === 0 && !more) return null
  return (
    <div className="grid gap-1.5">
      {launch.topEchoes.length > 0 && (
        <ul aria-label="Top echoes" className="grid gap-1.5">
          {launch.topEchoes.map((echo) => (
            <EchoRow key={echo.id} echo={echo} />
          ))}
        </ul>
      )}
      {more && (
        <ThreadLink
          launchId={launch.id}
          className="w-fit rounded-sm py-1 text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {more}
        </ThreadLink>
      )}
    </div>
  )
}

function EchoRow({ echo }: { echo: Launch }) {
  const like = useMutation(resonate())
  const unlike = useMutation(unresonate())
  const toggling = like.isPending || unlike.isPending
  const author = authorLabel(echo)
  return (
    <li className="flex items-start gap-3 text-[0.9375rem] leading-snug">
      <p className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        <span className="mr-1.5 font-semibold">{author.name}</span>
        <span className="whitespace-pre-wrap">{echo.content}</span>
      </p>
      <button
        type="button"
        aria-pressed={echo.resonatedByMe}
        aria-label={`${echo.resonatedByMe ? 'Resonating with' : 'Resonate with'} ${author.name}’s echo, ${echo.resonances} so far`}
        disabled={toggling}
        onClick={() => (echo.resonatedByMe ? unlike : like).mutate(echo.id)}
        className={cn(
          '-my-1 inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md px-2 font-mono text-xs text-muted-foreground tabular-nums hover:bg-glass-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
          echo.resonatedByMe && 'text-accent-foreground',
        )}
      >
        <span aria-hidden="true" className="font-sans font-semibold">
          {echo.resonatedByMe ? 'Resonating' : 'Resonate'}
        </span>
        {echo.resonances}
      </button>
    </li>
  )
}
