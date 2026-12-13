import { createFileRoute } from '@tanstack/react-router'

import { TripsPage } from '#features/trips/components/TripsPage'
import { getTrips } from '#services/bookings.service'

export const Route = createFileRoute('/_site/_authenticated/trips/')({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(getTrips())
  },
  component: TripsPage,
})
