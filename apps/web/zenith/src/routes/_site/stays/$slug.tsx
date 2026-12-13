import { createFileRoute, useLocation } from '@tanstack/react-router'

import { StayPage } from '#features/stays/components/StayPage'
import { parseStaySearch, type StaySearch } from '#lib/search'
import { getBookedNights, getStay } from '#services/stays.service'

/** A stay. The dates and guests picked so far are in the URL, so sign-in can bring the guest back to them. */
export const Route = createFileRoute('/_site/stays/$slug')({
  validateSearch: (search: Record<string, unknown>): StaySearch => parseStaySearch(search),
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(getStay(params.slug))
    void context.queryClient.prefetchQuery(getBookedNights(params.slug))
  },
  component: function Page() {
    const { slug } = Route.useParams()
    const search = Route.useSearch()
    const navigate = Route.useNavigate()
    const href = useLocation({ select: (location) => location.href })
    return (
      <StayPage
        slug={slug}
        search={search}
        onSearch={(next) => navigate({ search: next, replace: true, resetScroll: false })}
        onReserved={(bookingId) => navigate({ to: '/checkout/$bookingId', params: { bookingId } })}
        onSignIn={() => navigate({ to: '/sign-in', search: { redirect: href } })}
      />
    )
  },
})
