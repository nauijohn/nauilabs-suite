import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@nauilabs/ui/components/alert-dialog'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@nauilabs/ui/components/card'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useMutation, useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon, CircleAlertIcon, PartyPopperIcon, SearchXIcon } from 'lucide-react'
import { useState } from 'react'

import { PageMessage } from '#components/PageMessage'
import { PriceBreakdown } from '#components/PriceBreakdown'
import { StayScene } from '#components/StayScene'
import { formatDay, formatDayYear } from '#lib/dates'
import { formatMoney, plural } from '#lib/money'
import { type Booking, cancelBooking, getBooking } from '#services/bookings.service'

import { cancelWords } from '../lib/trips'
import { StatusBadge } from './StatusBadge'

/** One booking: the confirmation right after paying, and the receipt and cancel button ever after. */
export function TripPage({ bookingId, justPaid }: { bookingId: string; justPaid: boolean }) {
  const query = useQuery(getBooking(bookingId))

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-6 pt-10" aria-busy="true" aria-label="Loading your booking">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-80" />
      </div>
    )
  }
  if (query.isError) {
    return (
      <Alert variant="destructive" className="mt-10">
        <CircleAlertIcon />
        <AlertTitle>This booking didn’t load</AlertTitle>
        <AlertDescription>Check your connection and refresh the page.</AlertDescription>
      </Alert>
    )
  }
  const booking = query.data
  if (!booking) {
    return (
      <PageMessage icon={<SearchXIcon />} title="There’s no booking here" action={<Link to="/trips" className={buttonVariants({ variant: 'outline' })}>Your trips</Link>}>
        It may belong to another account, or the link is wrong.
      </PageMessage>
    )
  }

  const confirmed = booking.status === 'confirmed'
  return (
    <div className="flex flex-col gap-6 pt-4">
      <Link to="/trips" className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-2 w-fit text-muted-foreground' })}>
        <ArrowLeftIcon />
        Your trips
      </Link>

      {justPaid && confirmed && (
        <Alert className="border-good/40 motion-safe:animate-rise">
          <PartyPopperIcon className="text-good" />
          <AlertTitle>You’re booked</AlertTitle>
          <AlertDescription>
            Payment went through and the nights are yours. Quote <span className="font-mono text-foreground">{booking.reference}</span> if
            you need to get in touch.
          </AlertDescription>
        </Alert>
      )}

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h1 className="text-4xl">{booking.stay.name}</h1>
          <p className="text-muted-foreground">
            {booking.stay.region}, {booking.stay.country}
          </p>
        </div>
        <StatusBadge booking={booking} />
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-6">
          <div className="aspect-[16/8] overflow-hidden rounded-2xl ring-1 ring-border">
            <StayScene stay={booking.stay} />
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
            <Detail term="Check-in">{formatDay(booking.checkIn)}</Detail>
            <Detail term="Check-out">{formatDay(booking.checkOut)}</Detail>
            <Detail term="Guests">{plural(booking.guests, 'guest')}</Detail>
            <Detail term="Reference">
              <span className="font-mono">{booking.reference}</span>
            </Detail>
          </dl>
          <div className="flex flex-wrap gap-3">
            <Link to="/stays/$slug" params={{ slug: booking.stay.slug }} search={{}} className={buttonVariants({ variant: 'outline' })}>
              View the stay
            </Link>
            {booking.status === 'pending' && (
              <Link to="/checkout/$bookingId" params={{ bookingId: booking.id }} className={buttonVariants()}>
                Finish paying
              </Link>
            )}
            {booking.cancellable && <CancelButton booking={booking} />}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{confirmed || booking.paidWith ? 'Receipt' : 'Price'}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <PriceBreakdown
              nights={booking.nights}
              nightlyCents={booking.nightlyCents}
              cleaningCents={booking.cleaningCents}
              totalCents={booking.totalCents}
              currency={booking.currency}
              totalLabel={booking.paidWith ? 'Paid' : 'Total'}
            />
            <dl className="flex flex-col gap-2 text-sm">
              {booking.paidWith && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Paid with</dt>
                  <dd className="font-mono capitalize">
                    {booking.paidWith.brand} ···· {booking.paidWith.last4}
                  </dd>
                </div>
              )}
              {booking.cancelledAt && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">Cancelled</dt>
                  <dd>{formatDayYear(booking.cancelledAt.slice(0, 10))}</dd>
                </div>
              )}
              {booking.status === 'cancelled' && booking.paidWith && (
                <div className="flex justify-between gap-4 font-medium">
                  <dt>Refunded</dt>
                  <dd className="font-mono">{formatMoney(booking.refundedCents, booking.currency)}</dd>
                </div>
              )}
            </dl>
            {booking.status === 'expired' && (
              <p className="text-sm text-muted-foreground">The hold ran out before payment, so nothing was charged.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Detail({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{term}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

/** Cancelling asks first, and says exactly what comes back before anything happens. */
function CancelButton({ booking }: { booking: Booking }) {
  const [open, setOpen] = useState(false)
  const cancel = useMutation(cancelBooking(booking.id))
  const money = (cents: number) => formatMoney(cents, booking.currency)

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger render={<Button variant="destructive" />}>Cancel booking</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancel your stay at {booking.stay.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            {cancelWords(booking, money)} This can’t be undone, and the nights may be booked by someone else.
          </AlertDialogDescription>
        </AlertDialogHeader>
        {cancel.isError && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>The booking wasn’t cancelled. Try again in a moment.</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={cancel.isPending}>Keep booking</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate(undefined, { onSuccess: () => setOpen(false) })}
          >
            {cancel.isPending && <Spinner />}
            {cancel.isPending ? 'Cancelling…' : 'Cancel booking'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
