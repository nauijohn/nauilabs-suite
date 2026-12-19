import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { buttonVariants } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { CircleAlertIcon, TentIcon } from 'lucide-react'

import { PageMessage } from '#components/PageMessage'
import { StayScene } from '#components/StayScene'
import { formatDayYear, formatRange, todayIso } from '#lib/dates'
import { formatMoney, plural } from '#lib/money'
import { type Booking, getTrips } from '#services/bookings.service'

import { groupTrips } from '../lib/trips'
import { StatusBadge } from './StatusBadge'

/** Every booking the guest has made, grouped by what there is to do about it. */
export function TripsPage() {
  const trips = useQuery(getTrips())

  if (trips.isPending) {
    return (
      <div className="flex flex-col gap-4 pt-10" aria-busy="true" aria-label="Loading your trips">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
      </div>
    )
  }
  if (trips.isError) {
    return (
      <Alert variant="destructive" className="mt-10">
        <CircleAlertIcon />
        <AlertTitle>Your trips didn’t load</AlertTitle>
        <AlertDescription>Check your connection and refresh the page.</AlertDescription>
      </Alert>
    )
  }

  const groups = groupTrips(trips.data, todayIso())
  return (
    <div className="flex flex-col gap-10 pt-8">
      <h1 className="text-4xl">Your trips</h1>
      {trips.data.length === 0 ? (
        <PageMessage icon={<TentIcon />} title="No trips yet" action={<Link to="/" className={buttonVariants()}>Find a stay</Link>}>
          When you book a stay it will show up here.
        </PageMessage>
      ) : (
        <>
          <TripGroup title="Finish booking" note="These nights are held for a few minutes while you pay." bookings={groups.unpaid} />
          <TripGroup title="Upcoming" bookings={groups.upcoming} />
          <TripGroup title="Past" bookings={groups.past} />
          <TripGroup title="Cancelled and expired" bookings={groups.inactive} />
        </>
      )}
    </div>
  )
}

function TripGroup({ title, note, bookings }: { title: string; note?: string; bookings: ReadonlyArray<Booking> }) {
  if (bookings.length === 0) return null
  return (
    <section className="flex flex-col gap-4">
      <div>
        <h2 className="text-2xl">{title}</h2>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
      </div>
      <ul className="flex flex-col gap-3">
        {bookings.map((booking) => (
          <TripRow key={booking.id} booking={booking} />
        ))}
      </ul>
    </section>
  )
}

/** One booking. An unpaid one leads to checkout; anything else to its own page. */
function TripRow({ booking }: { booking: Booking }) {
  const rowClass =
    'group flex gap-4 rounded-xl border border-border bg-card p-3 outline-none transition-colors hover:border-border-strong focus-visible:ring-3 focus-visible:ring-ring/50'
  const body = (
    <>
      <div className="hidden aspect-[4/3] w-36 shrink-0 overflow-hidden rounded-lg sm:block">
        <StayScene stay={booking.stay} />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="truncate text-lg">{booking.stay.name}</h3>
          <StatusBadge booking={booking} />
        </div>
        <p className="text-sm text-muted-foreground">
          {booking.stay.region}, {booking.stay.country}
        </p>
        <p className="mt-auto text-sm">
          {formatRange(booking.checkIn, booking.checkOut)} {formatDayYear(booking.checkOut).slice(-4)}
          <span className="text-muted-foreground">
            {' '}
            · {plural(booking.nights, 'night')} · {plural(booking.guests, 'guest')} ·{' '}
          </span>
          <span className="font-mono">{formatMoney(booking.totalCents, booking.currency)}</span>
        </p>
      </div>
    </>
  )
  return (
    <li>
      {booking.status === 'pending' ? (
        <Link to="/checkout/$bookingId" params={{ bookingId: booking.id }} className={rowClass}>
          {body}
        </Link>
      ) : (
        <Link to="/trips/$bookingId" params={{ bookingId: booking.id }} className={rowClass}>
          {body}
        </Link>
      )}
    </li>
  )
}
