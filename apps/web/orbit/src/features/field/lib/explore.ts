import type { FeedSort } from '#services/launches.service'

/** Explore's tabs: two orders of everyone's launches, and the people search. */
export type ExploreTab = FeedSort | 'people'

export const EXPLORE_TABS: ReadonlyArray<{ readonly tab: ExploreTab; readonly label: string }> = [
  { tab: 'trending', label: 'Trending' },
  { tab: 'latest', label: 'Latest' },
  { tab: 'people', label: 'People' },
]

/** The tab from a URL search param; anything unknown opens on Trending. */
export function parseTab(value: unknown): ExploreTab {
  return EXPLORE_TABS.find((entry) => entry.tab === value)?.tab ?? 'trending'
}
