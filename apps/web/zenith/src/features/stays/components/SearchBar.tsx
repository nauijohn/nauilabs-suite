import { Button } from '@nauilabs/ui/components/button'
import { Field, FieldLabel } from '@nauilabs/ui/components/field'
import { Input } from '@nauilabs/ui/components/input'
import { NativeSelect, NativeSelectOption } from '@nauilabs/ui/components/native-select'
import { SearchIcon } from 'lucide-react'
import { type FormEvent, useState } from 'react'

import { plural } from '#lib/money'
import type { BrowseSearch } from '#lib/search'

import type { StayRange } from '../lib/range'
import { DatesField } from './DatesField'

const GUEST_CHOICES = [1, 2, 3, 4, 5, 6]

/** Where, when and how many. Nothing is searched until the form is sent; half-picked dates are left out. */
export function SearchBar({ search, today, onSearch }: { search: BrowseSearch; today: string; onSearch: (next: BrowseSearch) => void }) {
  const [q, setQ] = useState(search.q ?? '')
  const [range, setRange] = useState<StayRange>({ checkIn: search.checkIn, checkOut: search.checkOut })
  const [guests, setGuests] = useState(search.guests ?? 0)

  function onSubmit(event: FormEvent) {
    event.preventDefault()
    const dated = range.checkIn !== undefined && range.checkOut !== undefined
    onSearch({
      q: q.trim() || undefined,
      checkIn: dated ? range.checkIn : undefined,
      checkOut: dated ? range.checkOut : undefined,
      guests: guests || undefined,
    })
  }

  return (
    <form
      aria-label="Find a stay"
      onSubmit={onSubmit}
      className="grid gap-3 rounded-2xl border border-border bg-card/80 p-3 backdrop-blur-md sm:grid-cols-2 lg:grid-cols-[1.2fr_1.2fr_0.7fr_auto] lg:items-end"
    >
      <Field>
        <FieldLabel htmlFor="search-where">Where</FieldLabel>
        <Input
          id="search-where"
          className="h-11"
          placeholder="A region or country"
          value={q}
          maxLength={60}
          onChange={(e) => setQ(e.target.value)}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="search-dates">When</FieldLabel>
        <DatesField id="search-dates" range={range} onChange={setRange} today={today} />
      </Field>
      <Field>
        <FieldLabel htmlFor="search-guests">Guests</FieldLabel>
        <NativeSelect id="search-guests" className="w-full [&_select]:h-11" value={guests} onChange={(e) => setGuests(Number(e.target.value))}>
          <NativeSelectOption value={0}>Any</NativeSelectOption>
          {GUEST_CHOICES.map((count) => (
            <NativeSelectOption key={count} value={count}>
              {plural(count, 'guest')}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <Button type="submit" size="lg" className="h-11 px-6 text-base">
        <SearchIcon />
        Search
      </Button>
    </form>
  )
}
