import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { Galaxy } from '#components/Galaxy'
import { StarField } from '#components/StarField'
import { planetLabel } from '#lib/author'
import { getSession } from '#services/auth.service'
import { getMyPlanet } from '#services/planets.service'

import { MobileBar } from './MobileBar'
import { TopBar } from './TopBar'

/**
 * The frame around every signed-in page: the night sky and its galaxy, the bar of tabs
 * across the top (plus a bottom bar on phones), and the page in what is left.
 * The page is a size container, so pages lay themselves out by the room they
 * actually have.
 */
export function AppShell({ children }: { children: ReactNode }) {
  // The _authenticated route has already loaded both, so these don't suspend.
  const { data: user } = useSuspenseQuery(getSession())
  const { data: planet } = useSuspenseQuery(getMyPlanet())
  if (!user) return null
  // No planet yet means the set-up page, which is a full page of its own.
  if (!planet) return children
  const you = { ...planetLabel(planet), email: user.email }

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <StarField />
      {/* Low in the corner and running off it, clear of the reading column; its rim fades into the sky. */}
      <Galaxy className="fixed -right-[14vmax] -bottom-[20vmax] size-[72vmax] opacity-85 [mask-image:radial-gradient(closest-side,black_60%,transparent)]" />
      <a
        href="#content"
        className="fixed top-4 left-4 z-50 -translate-y-[200%] rounded-md bg-primary px-4 py-3 font-semibold text-primary-foreground focus-visible:translate-y-0"
      >
        Skip to content
      </a>

      <TopBar you={you} />

      <main
        id="content"
        tabIndex={-1}
        className="@container/page relative min-h-0 min-w-0 flex-1 pb-[calc(4rem+env(safe-area-inset-bottom))] outline-none md:pb-0"
      >
        {children}
      </main>

      <MobileBar />
    </div>
  )
}
