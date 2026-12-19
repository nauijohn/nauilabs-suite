import { Badge } from '@nauilabs/ui/components/badge'
import { CircleCheckIcon, CircleDashedIcon, CircleSlashIcon } from 'lucide-react'

import { todayIso } from '#lib/dates'
import type { Booking } from '#services/bookings.service'

import { statusWords } from '../lib/trips'

/** A booking's state as a word with an icon; the colour only backs them up. */
export function StatusBadge({ booking }: { booking: Booking }) {
  const { label, tone } = statusWords(booking, todayIso())
  if (tone === 'good') {
    return (
      <Badge variant="outline" className="border-good/40 text-good">
        <CircleCheckIcon />
        {label}
      </Badge>
    )
  }
  if (tone === 'waiting') {
    return (
      <Badge variant="outline" className="border-lamp/50 text-lamp">
        <CircleDashedIcon />
        {label}
      </Badge>
    )
  }
  return (
    <Badge variant="secondary" className="text-muted-foreground">
      <CircleSlashIcon />
      {label}
    </Badge>
  )
}
