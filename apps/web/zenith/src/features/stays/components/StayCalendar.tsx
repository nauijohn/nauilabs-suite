import { Calendar, CalendarDayButton } from '@nauilabs/ui/components/calendar'
import { cn } from '@nauilabs/ui/lib/utils'
import { type ComponentProps, useMemo } from 'react'

import { fromIso, toIso } from '#lib/dates'

import { moonOn } from '../lib/moon'
import { type CalendarRules, isSelectable, lastBookableDay, nextRange, type StayRange } from '../lib/range'
import { MoonGlyph } from './MoonGlyph'

/** Each day shows its date and that night's moon. */
function MoonDay({ children: _children, ...props }: ComponentProps<typeof CalendarDayButton>) {
  const moon = moonOn(toIso(props.day.date))
  return (
    <CalendarDayButton {...props} title={moon.name}>
      {props.day.date.getDate()}
      <MoonGlyph phase={moon.phase} className={cn('size-2.5', props.modifiers.disabled && 'opacity-40')} />
    </CalendarDayButton>
  )
}

/**
 * The calendar for choosing a stay: press a day to arrive, another to leave.
 * Taken and past days can't be pressed. What a press does is decided by
 * `nextRange` (lib/range.ts); this component only draws and reports.
 */
export function StayCalendar({
  range,
  onChange,
  today,
  booked,
  months = 1,
  className,
}: {
  range: StayRange
  onChange: (next: StayRange) => void
  today: string
  /** Nights someone else has. Leave out where availability isn't known (the search bar). */
  booked?: ReadonlySet<string>
  months?: 1 | 2
  className?: string
}) {
  const rules: CalendarRules = useMemo(() => ({ today, booked: booked ?? new Set<string>() }), [today, booked])
  const selected = range.checkIn ? { from: fromIso(range.checkIn), to: range.checkOut ? fromIso(range.checkOut) : undefined } : undefined

  return (
    <Calendar
      mode="range"
      numberOfMonths={months}
      selected={selected}
      // Selection is ours to decide: the widget's own range rules don't know a taken night can still be a check-out.
      onSelect={() => undefined}
      onDayClick={(date, modifiers) => {
        if (!modifiers.disabled) onChange(nextRange(range, toIso(date), rules))
      }}
      defaultMonth={fromIso(range.checkIn ?? today)}
      startMonth={fromIso(today)}
      endMonth={fromIso(lastBookableDay(today))}
      disabled={(date) => !isSelectable(toIso(date), range, rules)}
      showOutsideDays={false}
      components={{ DayButton: MoonDay }}
      className={cn('rounded-lg p-0 [--cell-size:--spacing(10)]', className)}
    />
  )
}
