/** A post as the side panel lists it: a short title from its first words. */
export interface Discussion {
  readonly id: string
  readonly title: string
  readonly likes: number
}

const TITLE_MAX = 60

export function titleOf(content: string): string {
  const oneLine = content.replace(/\s+/g, ' ').trim()
  if (oneLine.length <= TITLE_MAX) return oneLine
  const cut = oneLine.slice(0, TITLE_MAX)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > 30 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

/** The posts drawing the most resonance right now: top `limit` with at least one. */
export function activeDiscussions(
  posts: ReadonlyArray<{ readonly id: string; readonly content: string; readonly likes: number }>,
  limit = 3,
): ReadonlyArray<Discussion> {
  return [...posts]
    .filter((post) => post.likes > 0)
    .sort((a, b) => b.likes - a.likes)
    .slice(0, limit)
    .map((post) => ({ id: post.id, title: titleOf(post.content), likes: post.likes }))
}
