import { ArrowUpRight } from 'lucide-react';
import {
  NativeSelect,
  NativeSelectOption,
} from '@nauilabs/ui/components/native-select';
import { MILES, type Quote, type Trip } from '#lib/quote';

const flights = [0, 1, 2, 3, 4] as const;
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
export const money = (amount: number) => usd.format(amount);

export function QuotePanel({
  quote,
  trip,
  setTrip,
}: {
  quote: Quote | null;
  trip: Trip;
  setTrip: (trip: Trip) => void;
}) {
  return (
    <aside
      aria-labelledby="quote-title"
      className="flex min-w-0 flex-col self-start border border-foreground bg-card"
    >
      <div className="border-b-4 border-primary bg-truck px-5 py-5 text-cargo sm:px-6">
        <h2
          id="quote-title"
          className="font-sans text-sm font-extrabold tracking-[0.16em] uppercase"
        >
          Your move estimate
        </h2>
        {quote ? (
          <>
            <p
              aria-label="Move total"
              className="mt-2 font-display text-[clamp(2.6rem,4.5vw,4.7rem)] leading-none tracking-[-.065em] tabular-nums"
            >
              {money(quote.total)}
            </p>
            <p className="mt-2 text-sm font-semibold">
              {quote.truck.label} · {quote.truck.crew} movers · {quote.hours}{' '}
              hours
            </p>
          </>
        ) : (
          <p className="mt-3 text-lg font-bold">
            Add something to see your price.
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-4 sm:p-5">
        <div className="grid grid-cols-2 gap-2">
          <label className="grid min-w-0 gap-1 text-xs font-bold">
            Distance
            <NativeSelect
              value={trip.miles}
              className="w-full"
              onChange={(event) =>
                setTrip({
                  ...trip,
                  miles: Number(event.currentTarget.value) as Trip['miles'],
                })
              }
            >
              {MILES.map((miles) => (
                <NativeSelectOption key={miles} value={miles}>
                  {miles} miles
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="grid min-w-0 gap-1 text-xs font-bold">
            Flights of stairs
            <NativeSelect
              value={trip.flights}
              className="w-full"
              onChange={(event) =>
                setTrip({
                  ...trip,
                  flights: Number(event.currentTarget.value) as Trip['flights'],
                })
              }
            >
              {flights.map((count) => (
                <NativeSelectOption key={count} value={count}>
                  {count === 0 ? 'No stairs' : count}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
        </div>
        {quote && (
          <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 border-t border-dashed border-input pt-4 text-sm">
            <dt>
              Labour
              <span className="block text-xs text-muted-foreground">
                {quote.truck.crew} movers × {quote.hours} hours × $44
              </span>
              {trip.flights > 0 && (
                <span className="block text-xs text-muted-foreground">
                  Includes {trip.flights}{' '}
                  {trip.flights === 1 ? 'flight' : 'flights'} of stairs
                </span>
              )}
            </dt>
            <dd className="text-right font-bold tabular-nums">
              {money(quote.labour)}
            </dd>
            <dt>Truck fee</dt>
            <dd className="text-right font-bold tabular-nums">
              {money(quote.truckFee)}
            </dd>
            <dt>
              Distance{' '}
              <span className="text-xs text-muted-foreground">· $3 / mile</span>
            </dt>
            <dd className="text-right font-bold tabular-nums">
              {money(quote.distance)}
            </dd>
          </dl>
        )}
        <a
          href="#booking"
          className="flex min-h-11 items-center justify-between gap-2 bg-primary px-3 font-extrabold text-primary-foreground outline-offset-4 hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
        >
          Book this move <ArrowUpRight size={18} aria-hidden="true" />
        </a>
      </div>
    </aside>
  );
}
