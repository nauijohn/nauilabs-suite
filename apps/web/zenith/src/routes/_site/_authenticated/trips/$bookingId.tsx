import { createFileRoute } from '@tanstack/react-router'

import { TripPage } from '#features/trips/components/TripPage'
import { getBooking } from '#services/bookings.service'

/** A booking. `?paid=true` is set by checkout, to greet the guest once. */
export const Route = createFileRoute('/_site/_authenticated/trips/$bookingId')({
  validateSearch: (search: Record<string, unknown>): { paid?: boolean } => ({ paid: search.paid === true ? true : undefined }),
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(getBooking(params.bookingId))
  },
  component: function Page() {
    const { bookingId } = Route.useParams()
    const { paid } = Route.useSearch()
    return <TripPage bookingId={bookingId} justPaid={paid === true} />
  },
})
