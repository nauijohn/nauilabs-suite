import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { useQuery } from '@tanstack/react-query'
import { CircleAlertIcon, TelescopeIcon } from 'lucide-react'

import { PageMessage } from '#components/PageMessage'
import { StayScene } from '#components/StayScene'
import { formatRange, todayIso } from '#lib/dates'
import { plural } from '#lib/money'
import type { BrowseSearch } from '#lib/search'
import { searchStays } from '#services/stays.service'

import { SearchBar } from './SearchBar'
import { StayCard } from './StayCard'

function describe(search: BrowseSearch, count: number): string {
  const parts = [plural(count, 'stay')]
  if (search.q) parts.push(`matching “${search.q}”`)
  if (search.checkIn && search.checkOut) parts.push(`free ${formatRange(search.checkIn, search.checkOut)}`)
  if (search.guests) parts.push(`for ${plural(search.guests, 'guest')}`)
  return parts.join(' ')
}

/** The front page: what Zenith is, the search, and the stays that match it. */
export function BrowsePage({ search, onSearch }: { search: BrowseSearch; onSearch: (next: BrowseSearch) => void }) {
  const stays = useQuery(searchStays(search))
  const filtered = Boolean(search.q || search.checkIn || search.guests)

  return (
    <>
      <section className="relative -mx-4 mb-10 overflow-hidden sm:-mx-6 lg:mx-0 lg:mt-6 lg:rounded-3xl">
        <StayScene stay={{ slug: 'zenith-front', kind: 'observatory', terrain: 'alpine', bortle: 1 }} className="absolute inset-0" />
        <div className="relative flex flex-col gap-8 bg-gradient-to-t from-background via-background/40 to-transparent px-4 pt-20 pb-6 sm:px-8 sm:pt-28 lg:pt-36">
          <div className="max-w-2xl motion-safe:animate-rise">
            <h1 className="text-4xl leading-[1.05] sm:text-6xl">
              Stay where the sky <em className="text-lamp">still goes dark.</em>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-foreground/85">
              Cabins, domes and camps in the world’s dark-sky reserves. Pick your nights by the moon and see the Milky Way from bed.
            </p>
          </div>
          {/* Keyed by the URL's search, so going back or clearing resets what is typed. */}
          <SearchBar key={JSON.stringify(search)} search={search} today={todayIso()} onSearch={onSearch} />
        </div>
      </section>

      <section aria-labelledby="stays-title" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="stays-title" className="text-2xl">
            {filtered ? 'Stays for your search' : 'Every stay'}
          </h2>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {stays.data ? describe(search, stays.data.length) : ''}
            {filtered && (
              <Button variant="link" className="ml-2 h-auto p-0" onClick={() => onSearch({})}>
                Clear search
              </Button>
            )}
          </p>
        </div>

        {stays.isPending ? (
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading stays">
            {Array.from({ length: 6 }, (_, index) => (
              // oxlint-disable-next-line react/no-array-index-key
              <li key={index} className="flex flex-col gap-3">
                <Skeleton className="aspect-[4/3] rounded-xl" />
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
              </li>
            ))}
          </ul>
        ) : stays.isError ? (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>The stays didn’t load</AlertTitle>
            <AlertDescription>
              Check your connection, then{' '}
              <Button variant="link" className="h-auto p-0" onClick={() => stays.refetch()}>
                try again
              </Button>
              .
            </AlertDescription>
          </Alert>
        ) : stays.data.length === 0 ? (
          <PageMessage
            icon={<TelescopeIcon />}
            title="No stays match that search"
            action={
              <Button variant="outline" onClick={() => onSearch({})}>
                Show every stay
              </Button>
            }
          >
            Try other dates, fewer guests, or a wider place.
          </PageMessage>
        ) : (
          <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {stays.data.map((stay) => (
              <StayCard key={stay.id} stay={stay} search={{ checkIn: search.checkIn, checkOut: search.checkOut, guests: search.guests }} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
