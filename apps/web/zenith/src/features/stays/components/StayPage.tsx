import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { buttonVariants } from '@nauilabs/ui/components/button'
import { Separator } from '@nauilabs/ui/components/separator'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon, BedDoubleIcon, CheckIcon, CircleAlertIcon, DoorOpenIcon, MapPinOffIcon, SparklesIcon, UsersIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { PageMessage } from '#components/PageMessage'
import { StayScene } from '#components/StayScene'
import { plural } from '#lib/money'
import type { StaySearch } from '#lib/search'
import { getStay } from '#services/stays.service'

import { amenityLabel, kindLabel, skyWords } from '../lib/sky'
import { BookingPanel } from './BookingPanel'

/** One stay: what it is, how dark its sky is, and the panel that books it. */
export function StayPage({
  slug,
  search,
  onSearch,
  onReserved,
  onSignIn,
}: {
  slug: string
  search: StaySearch
  onSearch: (next: StaySearch) => void
  onReserved: (bookingId: string) => void
  onSignIn: () => void
}) {
  const query = useQuery(getStay(slug))
  const back = (
    <Link to="/" className={buttonVariants({ variant: 'ghost', size: 'sm', className: '-ml-2 w-fit text-muted-foreground' })}>
      <ArrowLeftIcon />
      All stays
    </Link>
  )

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-6 pt-6" aria-busy="true" aria-label="Loading the stay">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="aspect-[16/7] rounded-2xl" />
        <Skeleton className="h-40" />
      </div>
    )
  }
  if (query.isError) {
    return (
      <Alert variant="destructive" className="mt-10">
        <CircleAlertIcon />
        <AlertTitle>This stay didn’t load</AlertTitle>
        <AlertDescription>Check your connection and refresh the page.</AlertDescription>
      </Alert>
    )
  }
  const stay = query.data
  if (stay === null) {
    return (
      <PageMessage icon={<MapPinOffIcon />} title="There’s no stay here" action={<Link to="/" className={buttonVariants({ variant: 'outline' })}>See every stay</Link>}>
        It may have been taken down, or the link is wrong.
      </PageMessage>
    )
  }

  const sky = skyWords(stay.bortle)
  return (
    <article className="flex flex-col gap-6 pt-4">
      {back}
      <header className="flex flex-col gap-2">
        <h1 className="text-4xl sm:text-5xl">{stay.name}</h1>
        <p className="text-muted-foreground">
          {kindLabel(stay.kind)} in {stay.region}, {stay.country}
        </p>
      </header>

      <div className="aspect-[16/9] overflow-hidden rounded-2xl ring-1 ring-border sm:aspect-[16/7]">
        <StayScene stay={stay} />
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-8">
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Fact icon={<UsersIcon />}>Sleeps {stay.maxGuests}</Fact>
            <Fact icon={<DoorOpenIcon />}>{plural(stay.bedrooms, 'bedroom')}</Fact>
            <Fact icon={<BedDoubleIcon />}>{plural(stay.beds, 'bed')}</Fact>
          </ul>

          <p className="text-lg leading-relaxed text-foreground/90">{stay.description}</p>

          <Separator />

          <section aria-labelledby="sky-title" className="flex flex-col gap-3">
            <h2 id="sky-title" className="text-2xl">
              The sky here
            </h2>
            <div className="flex items-start gap-4 rounded-xl border border-border bg-card p-4">
              <span className="flex size-12 shrink-0 flex-col items-center justify-center rounded-lg bg-muted font-mono">
                <span className="text-[0.625rem] leading-none text-muted-foreground">Bortle</span>
                <span className="text-xl leading-tight font-semibold text-lamp">{stay.bortle}</span>
              </span>
              <div>
                <p className="flex items-center gap-2 font-medium">
                  <SparklesIcon className="size-4 text-lamp" />
                  {sky.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {sky.detail} The Bortle scale runs from 1, the darkest sky on Earth, to 9, a city centre.
                </p>
              </div>
            </div>
          </section>

          <section aria-labelledby="amenities-title" className="flex flex-col gap-3">
            <h2 id="amenities-title" className="text-2xl">
              What’s here
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {stay.amenities.map((amenity) => (
                <li key={amenity} className="flex items-center gap-2 text-sm">
                  <CheckIcon className="size-4 text-good" />
                  {amenityLabel(amenity)}
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="policy-title" className="flex flex-col gap-2">
            <h2 id="policy-title" className="text-2xl">
              Cancelling
            </h2>
            <p className="text-sm text-muted-foreground">
              Cancel 7 or more days before check-in for a full refund. From 6 days to 1 day before, half is refunded. On the day there
              is no refund.
            </p>
          </section>
        </div>

        <aside aria-label="Book this stay">
          <BookingPanel stay={stay} search={search} onSearch={onSearch} onReserved={onReserved} onSignIn={onSignIn} />
        </aside>
      </div>
    </article>
  )
}

function Fact({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2 text-muted-foreground [&_svg]:size-4">
      {icon}
      <span className="text-foreground">{children}</span>
    </li>
  )
}
