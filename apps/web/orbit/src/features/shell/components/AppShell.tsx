import { Button } from '@nauilabs/ui/components/button'
import { SidebarInset, SidebarProvider } from '@nauilabs/ui/components/sidebar'
import { useSuspenseQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { Monogram } from '#components/Monogram'
import { OrbitMark } from '#components/OrbitMark'
import { StarField } from '#components/StarField'
import { planetLabel } from '#lib/author'
import { getSession } from '#services/auth.service'
import { getMyPlanet } from '#services/planets.service'

import { AppSidebar } from './AppSidebar'
import { MobileBar } from './MobileBar'
import { UserMenu } from './UserMenu'

/**
 * The frame around every signed-in page: the night sky, the sidebar on the
 * window's left edge (a bottom bar on phones), and the page in what is left.
 * The page is a size container, so pages lay themselves out by the room they
 * actually have, whether the sidebar is open or folded.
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
    <SidebarProvider className="h-dvh overflow-hidden **:data-[slot=sidebar-gap]:duration-300 **:data-[slot=sidebar-gap]:ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:**:data-[slot=sidebar-gap]:transition-none">
      <StarField />
      <a
        href="#content"
        className="fixed top-4 left-4 z-50 -translate-y-[200%] rounded-md bg-primary px-4 py-3 font-semibold text-primary-foreground focus-visible:translate-y-0"
      >
        Skip to content
      </a>

      <AppSidebar you={you} />

      <SidebarInset
        id="content"
        tabIndex={-1}
        className="@container/page min-h-0 min-w-0 bg-transparent pb-[calc(4rem+env(safe-area-inset-bottom))] outline-none md:pb-0"
      >
        <div className="flex items-center justify-between px-4 pt-3 md:hidden">
          <OrbitMark />
          <UserMenu
            you={you}
            side="bottom"
            trigger={<Button variant="ghost" size="icon" className="size-11 rounded-full" aria-label={`Account: ${you.name}`} />}
          >
            <Monogram size="sm" tone={you.tone} initials={you.initials} />
          </UserMenu>
        </div>
        {children}
      </SidebarInset>

      <MobileBar />
    </SidebarProvider>
  )
}
