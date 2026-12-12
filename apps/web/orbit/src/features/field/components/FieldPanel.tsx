import type { Launch } from '#services/launches.service'

import { activeDiscussions } from '../lib/discussions'

/**
 * The side panel. Active discussions come from the feed itself; activity and
 * communities have no backend yet, so they say so instead of showing fakes.
 */
export function FieldPanel({
  launches,
  onOpenLaunch,
}: {
  launches: ReadonlyArray<Launch> | undefined
  /**
   * Given in the map view, where the feed's cards aren't on screen to jump
   * to: a discussion then opens its conversation instead.
   */
  onOpenLaunch?: (id: string) => void
}) {
  const discussions = activeDiscussions(launches ?? [])

  return (
    <>
      <section aria-labelledby="panel-discussions" className="glass-soft grid gap-2 rounded-xl p-4">
        <h2 id="panel-discussions" className="text-base tracking-[-0.01em]">
          Active discussions
        </h2>
        {discussions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Launches that start resonating show up here.</p>
        ) : (
          <ul className="grid divide-y divide-glass-line">
            {discussions.map((discussion) => (
              <li key={discussion.id}>
                <a
                  href={onOpenLaunch ? `?launch=${encodeURIComponent(discussion.id)}` : `#launch-${discussion.id}`}
                  onClick={
                    onOpenLaunch &&
                    ((event) => {
                      event.preventDefault()
                      onOpenLaunch(discussion.id)
                    })
                  }
                  className="group grid min-h-11 gap-1 py-2"
                >
                  <span className="text-sm leading-snug font-semibold group-hover:underline group-hover:underline-offset-3">
                    {discussion.title}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {discussion.resonances} {discussion.resonances === 1 ? 'resonance' : 'resonances'}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="panel-activity" className="glass-soft grid gap-2 rounded-xl p-4">
        <h2 id="panel-activity" className="text-base tracking-[-0.01em]">
          Unread activity
        </h2>
        <p className="text-sm text-muted-foreground">Echoes and drifts on your launches will show up here.</p>
      </section>

      <section aria-labelledby="panel-communities" className="glass-soft grid gap-2 rounded-xl p-4">
        <h2 id="panel-communities" className="text-base tracking-[-0.01em]">
          Your communities
        </h2>
        <p className="text-sm text-muted-foreground">
          Communities are on the way.
        </p>
      </section>
    </>
  )
}
