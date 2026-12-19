import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { Card, CardContent, CardHeader, CardTitle } from '@nauilabs/ui/components/card'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { cn } from '@nauilabs/ui/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CircleAlertIcon, ClockIcon, SearchXIcon, TimerOffIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { PageMessage } from '#components/PageMessage'
import { PriceBreakdown } from '#components/PriceBreakdown'
import { StayScene } from '#components/StayScene'
import { formatDay } from '#lib/dates'
import { plural } from '#lib/money'
import { getSession } from '#services/auth.service'
import { type Booking, bookingKeys, cancelBooking, getBooking, payBooking } from '#services/bookings.service'

import { countdown, payFailure } from '../lib/pay-messages'
import { CardForm } from './CardForm'

/**
 * Paying for a held booking. The nights are this guest's until the hold runs
 * out; the page counts that down and says so when it has. Anything that isn't
 * a pending booking (paid already, cancelled, expired, not found) gets a note
 * and a way onwards instead of a form.
 */
export function CheckoutPage({ bookingId, onPaid }: { bookingId: string; onPaid: (bookingId: string, justNow: boolean) => void }) {
  const query = useQuery(getBooking(bookingId))
  const booking = query.data

  // A paid booking belongs on its trip page, whether it was paid a moment ago on this page or
  // long before (an old link). Leaving happens in one place, here, once the booking reads as paid.
  const chargedHere = useRef(false)
  const paidAlready = booking?.status === 'confirmed'
  useEffect(() => {
    if (paidAlready) onPaid(bookingId, chargedHere.current)
  }, [paidAlready, bookingId, onPaid])

  if (query.isPending || paidAlready) {
    return (
      <div className="grid gap-8 pt-10 lg:grid-cols-[1fr_22rem]" aria-busy="true" aria-label="Loading checkout">
        <Skeleton className="h-96" />
        <Skeleton className="h-72" />
      </div>
    )
  }
  if (query.isError) {
    return (
      <Alert variant="destructive" className="mt-10">
        <CircleAlertIcon />
        <AlertTitle>Checkout didn’t load</AlertTitle>
        <AlertDescription>Nothing has been charged. Check your connection and refresh the page.</AlertDescription>
      </Alert>
    )
  }
  if (!booking) {
    return (
      <PageMessage icon={<SearchXIcon />} title="There’s no booking here" action={<Link to="/" className={buttonVariants({ variant: 'outline' })}>Browse stays</Link>}>
        It may belong to another account, or the link is wrong.
      </PageMessage>
    )
  }
  if (booking.status !== 'pending') return <HoldGone booking={booking} />
  return <Pending booking={booking} onCharging={() => (chargedHere.current = true)} />
}

/** The hold ran out, or the reservation was dropped. Nothing was charged; offer the same dates again. */
function HoldGone({ booking }: { booking: Booking }) {
  return (
    <PageMessage
      icon={<TimerOffIcon />}
      title={booking.status === 'expired' ? 'The hold on these nights has ended' : 'This reservation was cancelled'}
      action={
        <Link
          to="/stays/$slug"
          params={{ slug: booking.stay.slug }}
          search={{ checkIn: booking.checkIn, checkOut: booking.checkOut, guests: booking.guests }}
          className={buttonVariants()}
        >
          Back to {booking.stay.name}
        </Link>
      }
    >
      Nothing was charged. If the nights are still free you can reserve them again.
    </PageMessage>
  )
}

function Pending({ booking, onCharging }: { booking: Booking; onCharging: () => void }) {
  const session = useQuery(getSession())
  const pay = useMutation(payBooking(booking.id))
  const drop = useMutation(cancelBooking(booking.id))

  return (
    <div className="flex flex-col gap-6 pt-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl">Confirm and pay</h1>
        <p className="text-muted-foreground">
          {booking.stay.name}, {formatDay(booking.checkIn)} to {formatDay(booking.checkOut)}
        </p>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="flex flex-col gap-5">
          {booking.holdExpiresAt && <HoldCountdown bookingId={booking.id} holdExpiresAt={booking.holdExpiresAt} />}

          <Card>
            <CardHeader>
              <CardTitle>Pay with card</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              {pay.isError && (
                <Alert variant="destructive">
                  <CircleAlertIcon />
                  <AlertTitle>Payment didn’t go through</AlertTitle>
                  <AlertDescription>{payFailure(pay.error)}</AlertDescription>
                </Alert>
              )}
              <CardForm
                defaultName={session.data?.email.split('@')[0] ?? ''}
                totalCents={booking.totalCents}
                currency={booking.currency}
                busy={pay.isPending}
                onEdit={() => pay.isError && pay.reset()}
                onPay={(card) => {
                  onCharging()
                  pay.mutate(card)
                }}
              />
            </CardContent>
          </Card>

          <Button
            variant="ghost"
            className="w-fit text-muted-foreground"
            disabled={drop.isPending || pay.isPending}
            onClick={() => drop.mutate()}
          >
            {drop.isPending ? 'Letting the nights go…' : 'Changed your mind? Release these nights'}
          </Button>
        </div>

        <Card className="overflow-hidden pt-0">
          <div className="aspect-[16/9]">
            <StayScene stay={booking.stay} />
          </div>
          <CardHeader>
            <CardTitle>{booking.stay.name}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {booking.stay.region}, {booking.stay.country}
            </p>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Check-in</dt>
                <dd className="font-medium">{formatDay(booking.checkIn)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Check-out</dt>
                <dd className="font-medium">{formatDay(booking.checkOut)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Guests</dt>
                <dd className="font-medium">{plural(booking.guests, 'guest')}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="font-mono font-medium">{booking.reference}</dd>
              </div>
            </dl>
            <PriceBreakdown
              nights={booking.nights}
              nightlyCents={booking.nightlyCents}
              cleaningCents={booking.cleaningCents}
              totalCents={booking.totalCents}
              currency={booking.currency}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/** How long the nights are still held. When it reaches zero the booking is read again, and the page changes. */
function HoldCountdown({ bookingId, holdExpiresAt }: { bookingId: string; holdExpiresAt: string }) {
  const client = useQueryClient()
  const [now, setNow] = useState(() => Date.now())
  const left = countdown(holdExpiresAt, now)

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (left.expired) void client.invalidateQueries({ queryKey: bookingKeys.byId(bookingId) })
  }, [left.expired, client, bookingId])

  return (
    <p
      role="timer"
      aria-live="off"
      className={cn('flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-3 text-sm', left.urgent && 'border-lamp/60')}
    >
      <ClockIcon className={cn('size-4', left.urgent ? 'text-lamp' : 'text-muted-foreground')} />
      <span>
        These nights are held for you for <span className="font-mono font-semibold">{left.text}</span>
        {left.urgent && !left.expired && <span className="text-lamp"> · nearly up</span>}
      </span>
    </p>
  )
}
