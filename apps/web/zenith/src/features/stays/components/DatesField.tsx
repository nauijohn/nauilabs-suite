import { Button } from '@nauilabs/ui/components/button'
import { Popover, PopoverContent, PopoverTrigger } from '@nauilabs/ui/components/popover'
import { CalendarDaysIcon } from 'lucide-react'
import { useState } from 'react'

import { formatRange } from '#lib/dates'
import { plural } from '#lib/money'
import { nightsBetween } from '#lib/dates'

import type { StayRange } from '../lib/range'
import { StayCalendar } from './StayCalendar'

/** The dates in the search bar: a button that opens the calendar. Closes itself once both dates are picked. */
export function DatesField({ id, range, onChange, today }: { id: string; range: StayRange; onChange: (next: StayRange) => void; today: string }) {
  const [open, setOpen] = useState(false)
  const complete = range.checkIn !== undefined && range.checkOut !== undefined

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={<Button id={id} type="button" variant="outline" className="h-11 w-full justify-start gap-2 font-normal" />}
      >
        <CalendarDaysIcon className="text-muted-foreground" />
        {complete ? (
          <span>
            {formatRange(range.checkIn!, range.checkOut!)}{' '}
            <span className="text-muted-foreground">· {plural(nightsBetween(range.checkIn!, range.checkOut!), 'night')}</span>
          </span>
        ) : range.checkIn ? (
          <span className="text-muted-foreground">Pick a check-out day</span>
        ) : (
          <span className="text-muted-foreground">Any dates</span>
        )}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-3 p-3">
        <StayCalendar
          range={range}
          today={today}
          months={2}
          onChange={(next) => {
            onChange(next)
            if (next.checkIn && next.checkOut) setOpen(false)
          }}
        />
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">The small moon on each day is that night’s phase.</p>
          <Button type="button" variant="ghost" size="sm" disabled={!range.checkIn} onClick={() => onChange({})}>
            Clear dates
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
