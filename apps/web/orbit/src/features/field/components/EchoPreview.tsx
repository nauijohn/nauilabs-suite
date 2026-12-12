import { Link } from '@tanstack/react-router'

import { authorLabel } from '#lib/author'
import { relativeTime } from '#lib/relative-time'
import type { Launch } from '#services/launches.service'

import { Monogram } from '#components/Monogram'

import { viewAllEchoes } from '../lib/echoes'
import { ResonateButton } from './ResonateButton'
import { ThreadLink } from './ThreadLink'

/**
 * The echoes shown under a launch in the Field, as speech bubbles beside each
 * planet's monogram: its most-resonated few, then a link to the whole
 * conversation when there are more. Rows keep their order while you look.
 */
export function EchoPreview({ launch, label }: { launch: Launch; label: string }) {
  const more = viewAllEchoes(launch.echoes, launch.topEchoes.length)
  if (launch.topEchoes.length === 0 && !more) return null
  return (
    <div className="grid gap-3">
      {launch.topEchoes.length > 0 && (
        <ul aria-label={`Top echoes on ${label}’s launch`} className="grid gap-3">
          {launch.topEchoes.map((echo) => (
            <EchoRow key={echo.id} echo={echo} />
          ))}
        </ul>
      )}
      {more && (
        <ThreadLink
          launchId={launch.id}
          className="ml-11 w-fit rounded-sm text-sm font-semibold text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {more}
        </ThreadLink>
      )}
    </div>
  )
}

function EchoRow({ echo }: { echo: Launch }) {
  const author = authorLabel(echo)
  return (
    <li className="flex items-start gap-3">
      <Monogram size="sm" tone={author.tone} initials={author.initials} />
      <div className="grid min-w-0 flex-1 justify-items-start gap-0.5">
        <div className="max-w-full rounded-xl rounded-tl-sm bg-glass-field px-3.5 py-2 ring-1 ring-glass-line">
          <p className="text-sm font-semibold">
            <Link to="/planets/$handle" params={{ handle: echo.planet.handle }} className="hover:underline focus-visible:underline">
              {author.name}
            </Link>
          </p>
          <p className="text-[0.9375rem] leading-snug whitespace-pre-wrap [overflow-wrap:anywhere]">{echo.content}</p>
        </div>
        <div className="flex items-center gap-2 pl-3.5">
          <time dateTime={echo.createdAt} className="text-xs text-muted-foreground">
            {relativeTime(echo.createdAt)}
          </time>
          <ResonateButton launch={echo} size="sm" subject={`${author.name}’s echo`} />
        </div>
      </div>
    </li>
  )
}
