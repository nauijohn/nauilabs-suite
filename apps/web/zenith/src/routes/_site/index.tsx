import { createFileRoute } from '@tanstack/react-router'

import { BrowsePage } from '#features/stays/components/BrowsePage'
import { type BrowseSearch, parseBrowseSearch } from '#lib/search'
import { searchStays } from '#services/stays.service'

/** The front page. The search lives in the URL, so a search can be linked to and the back button undoes it. */
export const Route = createFileRoute('/_site/')({
  validateSearch: (search: Record<string, unknown>): BrowseSearch => parseBrowseSearch(search),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    void context.queryClient.prefetchQuery(searchStays(deps))
  },
  component: function Page() {
    const search = Route.useSearch()
    const navigate = Route.useNavigate()
    return <BrowsePage search={search} onSearch={(next) => navigate({ search: next })} />
  },
})
