import type { Launch } from '#services/launches.service'

import { activeDiscussions } from '../lib/discussions'

/**
 * The side panel. Active discussions come from the feed itself; activity and
 * communities have no backend yet, so they say so instead of showing fakes.
 */
export function FieldPanel({ launches }: { launches: ReadonlyArray<Launch> | undefined }) {
  const discussions = activeDiscussions(launches ?? [])

  return (
    <>
      <section aria-labelledby="panel-discussions" className="grid gap-2 rounded-xl border border-border bg-raised p-4">
        <h2 id="panel-discussions" className="text-base tracking-[-0.01em]">
          Active discussions
        </h2>
        {discussions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Launches that start resonating show up here.</p>
        ) : (
          <ul className="grid divide-y divide-border">
            {discussions.map((discussion) => (
              <li key={discussion.id}>
                <a href={`#launch-${discussion.id}`} className="group grid min-h-11 gap-1 py-2">
                  <span className="text-sm leading-snug font-semibold group-hover:underline group-hover:underline-offset-3">
                    {discussion.title}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {discussion.likes} {discussion.likes === 1 ? 'resonance' : 'resonances'}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="panel-activity" className="grid gap-2">
        <h2 id="panel-activity" className="text-base tracking-[-0.01em]">
          Unread activity
        </h2>
        <p className="text-sm text-muted-foreground">Echoes and drifts on your launches will show up here.</p>
      </section>

      <section aria-labelledby="panel-communities" className="grid gap-2">
        <h2 id="panel-communities" className="text-base tracking-[-0.01em]">
          Your communities
        </h2>
        <p className="rounded-md border border-dashed border-border-strong p-4 text-sm text-muted-foreground">
          Communities are on the way.
        </p>
      </section>
    </>
  )
}
