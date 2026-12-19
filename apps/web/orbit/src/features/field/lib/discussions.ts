/** A launch as the side panel lists it: a short title from its first words. */
export interface Discussion {
  readonly id: string
  readonly title: string
  readonly resonances: number
}

const TITLE_MAX = 60

export function titleOf(content: string): string {
  const oneLine = content.replace(/\s+/g, ' ').trim()
  if (oneLine.length <= TITLE_MAX) return oneLine
  const cut = oneLine.slice(0, TITLE_MAX)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > 30 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

/** The launches drawing the most resonance right now: top `limit` with at least one. */
export function activeDiscussions(
  launches: ReadonlyArray<{ readonly id: string; readonly content: string; readonly resonances: number }>,
  limit = 3,
): ReadonlyArray<Discussion> {
  return [...launches]
    .filter((launch) => launch.resonances > 0)
    .sort((a, b) => b.resonances - a.resonances)
    .slice(0, limit)
    .map((launch) => ({ id: launch.id, title: titleOf(launch.content), resonances: launch.resonances }))
}
