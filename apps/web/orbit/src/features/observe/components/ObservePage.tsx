import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button } from '@nauilabs/ui/components/button'
import { Input } from '@nauilabs/ui/components/input'
import { Skeleton } from '@nauilabs/ui/components/skeleton'
import { keepPreviousData, useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { CircleAlertIcon, SearchIcon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { getMyPlanet, searchPlanets } from '#services/planets.service'

import { PlanetRow } from './PlanetRow'

/** How long typing pauses before the search runs. */
const SEARCH_DELAY_MS = 250

/**
 * Observe: find planets by handle or name, and orbit them. The search lives in
 * the URL (`?q=`), so it survives reloads and back/forward; an empty box shows
 * the newest planets.
 */
export function ObservePage({ query, onQuery }: { query: string; onQuery: (query: string) => void }) {
  // What's in the box right now; the URL (and the search) follows a moment later.
  const [typed, setTyped] = useState(query)
  // A search the box sent that the URL hasn't caught up with yet, and the URL's
  // search as last seen. When the URL changes, it's either the box's own search
  // arriving (keep what's typed, which may be further along) or a change from
  // elsewhere, like Back or a link (the box follows it).
  const [sent, setSent] = useState<string | null>(null)
  const [seen, setSeen] = useState(query)
  if (query !== seen) {
    setSeen(query)
    if (sent !== null && query.trim() === sent.trim()) setSent(null)
    else setTyped(query)
  }
  useEffect(() => {
    if (typed.trim() === query.trim()) return
    const timer = setTimeout(() => {
      setSent(typed)
      onQuery(typed)
    }, SEARCH_DELAY_MS)
    return () => clearTimeout(timer)
  }, [typed, query, onQuery])

  const { data: me } = useSuspenseQuery(getMyPlanet())
  const found = useQuery({ ...searchPlanets(query), placeholderData: keepPreviousData })
  const searching = query.trim() !== ''

  return (
    <div className="mx-auto grid h-full min-h-0 w-full max-w-[46rem] grid-rows-[auto_auto_minmax(0,1fr)] px-4 md:px-8">
      <header className="grid gap-1 pt-5 pb-5 md:pt-8">
        <p className="font-mono text-xs tracking-[0.12em] text-bronze uppercase">Find people</p>
        <h1 className="text-[clamp(2rem,1.6rem+1vw,2.75rem)] leading-none font-bold tracking-[-0.045em]">Observe</h1>
      </header>

      <search className="relative">
        <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          aria-label="Search people"
          placeholder="Search people…"
          maxLength={50}
          autoComplete="off"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          className="h-11 pl-9"
        />
      </search>

      <section aria-labelledby="observe-results" aria-busy={found.isFetching} className="-mx-2 grid min-h-0 content-start gap-3 overflow-y-auto overscroll-y-contain px-2 pt-5 pb-8">
        <h2 id="observe-results" className="font-mono text-xs tracking-[0.12em] text-muted-foreground uppercase">
          {searching ? `Planets matching “${query.trim()}”` : 'Newest planets'}
        </h2>
        {found.isPending ? (
          <ResultsSkeleton />
        ) : found.isError ? (
          <Alert variant="destructive" className="glass-soft border-0">
            <CircleAlertIcon />
            <AlertTitle>The search didn’t load</AlertTitle>
            <AlertDescription className="grid gap-3">
              Something went wrong.
              <Button variant="outline" className="w-fit" onClick={() => found.refetch()}>
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : found.data.length === 0 ? (
          <p className="glass-soft rounded-xl px-6 py-12 text-center text-muted-foreground">
            {searching ? `No planets match “${query.trim()}”.` : 'No planets yet.'}
          </p>
        ) : (
          <ul className="grid gap-3">
            {found.data.map((planet) => (
              <PlanetRow key={planet.userId} planet={planet} isYou={planet.userId === me?.userId} />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

function ResultsSkeleton() {
  return (
    <div className="grid gap-3" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="glass-soft flex items-center gap-4 rounded-xl p-4">
          <Skeleton className="size-10 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}
