import { createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'

import { CheckoutPage } from '#features/checkout/components/CheckoutPage'
import { getBooking } from '#services/bookings.service'

export const Route = createFileRoute('/_site/_authenticated/checkout/$bookingId')({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(getBooking(params.bookingId))
  },
  component: function Page() {
    const { bookingId } = Route.useParams()
    const navigate = Route.useNavigate()
    // Replaces checkout in history: going back from the confirmation must not land on a paid checkout.
    const onPaid = useCallback(
      (id: string, justNow: boolean) =>
        navigate({ to: '/trips/$bookingId', params: { bookingId: id }, search: { paid: justNow ? true : undefined }, replace: true }),
      [navigate],
    )
    return <CheckoutPage bookingId={bookingId} onPaid={onPaid} />
  },
})
