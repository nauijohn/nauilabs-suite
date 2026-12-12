import { createFileRoute } from '@tanstack/react-router'

import { ObservePage } from '#features/observe/components/ObservePage'
import { searchPlanets } from '#services/planets.service'

/** Observe: find planets and orbit them. `?q=` holds the search. */
export const Route = createFileRoute('/_authenticated/observe')({
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    q: typeof search.q === 'string' && search.q.trim() !== '' ? search.q : undefined,
  }),
  loaderDeps: ({ search }) => ({ q: search.q ?? '' }),
  loader: ({ context, deps }) => void context.queryClient.prefetchQuery(searchPlanets(deps.q)),
  component: function Page() {
    const { q } = Route.useSearch()
    const navigate = Route.useNavigate()
    return (
      <ObservePage
        query={q ?? ''}
        onQuery={(next) => navigate({ search: { q: next.trim() === '' ? undefined : next }, replace: true })}
      />
    )
  },
})
