import { Alert, AlertDescription } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@nauilabs/ui/components/card'
import { Field, FieldLabel } from '@nauilabs/ui/components/field'
import { NativeSelect, NativeSelectOption } from '@nauilabs/ui/components/native-select'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CircleAlertIcon } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PriceBreakdown } from '#components/PriceBreakdown'
import { formatDay, nightsOf, todayIso } from '#lib/dates'
import { formatMoney, plural } from '#lib/money'
import type { StaySearch } from '#lib/search'
import { getSession } from '#services/auth.service'
import { reserve } from '#services/bookings.service'
import { getBookedNights, type Stay } from '#services/stays.service'

import { moonlightOver, moonOn, VERDICT_WORDS } from '../lib/moon'
import { quote } from '../lib/pricing'
import { validRange } from '../lib/range'
import { reserveFailure } from '../lib/reserve-messages'
import { MoonGlyph } from './MoonGlyph'
import { StayCalendar } from './StayCalendar'

/**
 * Choosing dates and guests for one stay, and starting checkout. The choices
 * live in the URL (`search`), so they survive a refresh and the trip through
 * sign-in. Reserving holds the nights and hands over to the checkout page.
 */
export function BookingPanel({
  stay,
  search,
  onSearch,
  onReserved,
  onSignIn,
}: {
  stay: Stay
  search: StaySearch
  onSearch: (next: StaySearch) => void
  onReserved: (bookingId: string) => void
  onSignIn: () => void
}) {
  const today = todayIso()
  const session = useQuery(getSession())
  const bookedNights = useQuery(getBookedNights(stay.slug))
  const booking = useMutation(reserve())

  const booked = useMemo(() => new Set(bookedNights.data ?? []), [bookedNights.data])
  // The URL holds a finished pair of dates or none. A check-in still waiting for its check-out lives here.
  const [arriving, setArriving] = useState<string>()
  // Dates from a link may have been taken since; show only what can still be booked.
  const chosen = bookedNights.data ? validRange(search, { today, booked }) : { checkIn: search.checkIn, checkOut: search.checkOut }
  const range = arriving === undefined ? chosen : { checkIn: arriving }
  const guests = Math.min(search.guests ?? 2, stay.maxGuests)
  const complete = range.checkIn !== undefined && range.checkOut !== undefined
  const price = complete ? quote(stay, range.checkIn!, range.checkOut!) : null
  const nights = complete ? nightsOf(range.checkIn!, range.checkOut!) : []
  const moonlight = complete ? moonlightOver(nights) : null
  // The moon drawn beside the verdict is the one on the middle night of the stay.
  const middleNight = nights[Math.floor(nights.length / 2)]
  const signedIn = Boolean(session.data)

  function onReserve() {
    if (!complete) return
    if (!signedIn) return onSignIn()
    booking.mutate(
      { staySlug: stay.slug, checkIn: range.checkIn!, checkOut: range.checkOut!, guests },
      { onSuccess: (made) => onReserved(made.id) },
    )
  }

  return (
    <Card className="lg:sticky lg:top-24">
      <CardHeader>
        <CardTitle className="font-sans text-base font-normal">
          <span className="font-mono text-2xl font-semibold">{formatMoney(stay.nightlyCents, stay.currency)}</span>{' '}
          <span className="text-muted-foreground">a night</span>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium" id="panel-dates">
            {complete
              ? `${formatDay(range.checkIn!)} to ${formatDay(range.checkOut!)}`
              : range.checkIn
                ? `Arriving ${formatDay(range.checkIn)}. Now pick the day you leave.`
                : 'Pick the day you arrive'}
          </p>
          <StayCalendar
            range={range}
            today={today}
            booked={booked}
            onChange={(next) => {
              booking.reset()
              if (next.checkOut === undefined) return setArriving(next.checkIn)
              setArriving(undefined)
              onSearch({ ...search, checkIn: next.checkIn, checkOut: next.checkOut })
            }}
            className="mx-auto"
          />
          <p className="text-xs text-muted-foreground">Greyed-out days are taken. The small moon is that night’s phase.</p>
        </div>

        <Field>
          <FieldLabel htmlFor="panel-guests">Guests</FieldLabel>
          <NativeSelect
            id="panel-guests"
            className="w-full [&_select]:h-10"
            value={guests}
            onChange={(e) => onSearch({ ...search, guests: Number(e.target.value) })}
          >
            {Array.from({ length: stay.maxGuests }, (_, index) => index + 1).map((count) => (
              <NativeSelectOption key={count} value={count}>
                {plural(count, 'guest')}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        {moonlight && middleNight && (
          <div className="flex gap-3 rounded-lg bg-muted/60 p-3 text-sm">
            <MoonGlyph phase={moonOn(middleNight).phase} className="mt-0.5 size-5 shrink-0" />
            <p>
              <span className="font-medium">
                {VERDICT_WORDS[moonlight.verdict].title} · {Math.round(moonlight.average * 100)}% lit.
              </span>{' '}
              <span className="text-muted-foreground">{VERDICT_WORDS[moonlight.verdict].detail}</span>
            </p>
          </div>
        )}

        {price && (
          <PriceBreakdown
            nights={price.nights}
            nightlyCents={stay.nightlyCents}
            cleaningCents={price.cleaningCents}
            totalCents={price.totalCents}
            currency={stay.currency}
          />
        )}

        {booking.isError && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertDescription>{reserveFailure(booking.error)}</AlertDescription>
          </Alert>
        )}
      </CardContent>

      <CardFooter className="flex-col items-stretch gap-2">
        <Button size="lg" className="h-12 text-base" disabled={!complete || booking.isPending || session.isPending} onClick={onReserve}>
          {booking.isPending && <Spinner />}
          {booking.isPending ? 'Holding your nights…' : !complete ? 'Choose your dates' : signedIn ? 'Reserve' : 'Sign in to reserve'}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {complete ? 'Reserving holds these nights for 15 minutes while you pay.' : 'You won’t be charged until checkout.'}
        </p>
      </CardFooter>
    </Card>
  )
}
