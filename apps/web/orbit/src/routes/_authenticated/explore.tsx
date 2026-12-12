import { createFileRoute } from '@tanstack/react-router'

import { ExplorePage } from '#features/field/components/ExplorePage'
import { ObservePage } from '#features/observe/components/ObservePage'
import { PeopleToOrbit } from '#features/observe/components/PeopleToOrbit'

/**
 * Explore: everyone's launches (`?tab=latest`, Trending by default) and the
 * people search (`?tab=people`, with `?q=` holding the search). The feeds
 * (Field) and the search (Observe) are joined here, so neither feature
 * imports the other.
 */
export const Route = createFileRoute('/_authenticated/explore')({
  validateSearch: (search: Record<string, unknown>): { tab?: string; q?: string } => ({
    tab: typeof search.tab === 'string' && search.tab !== '' ? search.tab : undefined,
    q: typeof search.q === 'string' && search.q.trim() !== '' ? search.q : undefined,
  }),
  component: function Page() {
    const { tab, q } = Route.useSearch()
    const navigate = Route.useNavigate()
    return (
      <ExplorePage
        tab={tab}
        // The search belongs to People; leaving the tab drops it.
        onTab={(next) => navigate({ search: { tab: next === 'trending' ? undefined : next }, replace: true })}
        suggestions={<PeopleToOrbit />}
        people={
          <ObservePage
            query={q ?? ''}
            onQuery={(next) => navigate({ search: { tab: 'people', q: next.trim() === '' ? undefined : next }, replace: true })}
          />
        }
      />
    )
  },
})
