import { Link } from '@tanstack/react-router'

import { StayScene } from '#components/StayScene'
import { formatMoney, plural } from '#lib/money'
import type { StaySearch } from '#lib/search'
import type { Stay } from '#services/stays.service'

import { kindLabel } from '../lib/sky'
import { quote } from '../lib/pricing'
import { SkyBadge } from './SkyBadge'

/** One stay in the grid. The whole card is the link; the dates and guests chosen so far go with it. */
export function StayCard({ stay, search }: { stay: Stay; search: StaySearch }) {
  const total = search.checkIn && search.checkOut ? quote(stay, search.checkIn, search.checkOut) : null
  return (
    <li>
      <Link
        to="/stays/$slug"
        params={{ slug: stay.slug }}
        search={search}
        className="group flex h-full flex-col gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <div className="relative aspect-[4/3] overflow-hidden rounded-xl ring-1 ring-border">
          <StayScene stay={stay} className="transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none" />
          <SkyBadge bortle={stay.bortle} className="absolute top-3 left-3 bg-background/70 backdrop-blur-sm" />
        </div>
        <div className="flex flex-1 flex-col gap-1 px-1">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-lg leading-snug group-hover:underline group-hover:decoration-lamp group-hover:underline-offset-4">{stay.name}</h3>
            <span className="shrink-0 text-sm text-muted-foreground">{kindLabel(stay.kind)}</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {stay.region}, {stay.country}
          </p>
          <p className="line-clamp-2 text-sm text-muted-foreground">{stay.summary}</p>
          <p className="mt-auto pt-2 text-sm">
            <span className="font-mono text-base font-semibold">{formatMoney(stay.nightlyCents, stay.currency)}</span>{' '}
            <span className="text-muted-foreground">a night · sleeps {stay.maxGuests}</span>
            {total && (
              <span className="text-muted-foreground">
                {' '}
                · {formatMoney(total.totalCents, stay.currency)} for {plural(total.nights, 'night')}
              </span>
            )}
          </p>
        </div>
      </Link>
    </li>
  )
}
