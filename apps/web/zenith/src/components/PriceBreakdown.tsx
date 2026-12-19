import { Separator } from '@nauilabs/ui/components/separator'

import { formatMoney, plural } from '#lib/money'

/** Nights, cleaning fee and the total, as lines. Used wherever a price is shown before or after paying. */
export function PriceBreakdown({
  nights,
  nightlyCents,
  cleaningCents,
  totalCents,
  currency,
  totalLabel = 'Total',
}: {
  nights: number
  nightlyCents: number
  cleaningCents: number
  totalCents: number
  currency: string
  totalLabel?: string
}) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      <div className="flex justify-between gap-4">
        <dt className="text-muted-foreground">
          {formatMoney(nightlyCents, currency)} × {plural(nights, 'night')}
        </dt>
        <dd className="font-mono">{formatMoney(nights * nightlyCents, currency)}</dd>
      </div>
      <div className="flex justify-between gap-4">
        <dt className="text-muted-foreground">Cleaning fee</dt>
        <dd className="font-mono">{formatMoney(cleaningCents, currency)}</dd>
      </div>
      <Separator className="my-1" />
      <div className="flex justify-between gap-4 text-base font-semibold">
        <dt>
          {totalLabel} <span className="font-normal text-muted-foreground">({currency})</span>
        </dt>
        <dd className="font-mono">{formatMoney(totalCents, currency)}</dd>
      </div>
    </dl>
  )
}
