import { Button } from '@nauilabs/ui/components/button'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { cn } from '@nauilabs/ui/lib/utils'
import { BellIcon, LogOutIcon, MessageSquareIcon, PlusIcon, UsersIcon, UsersRoundIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { Monogram } from '#components/Monogram'
import { OrbitMark } from '#components/OrbitMark'
import { useSignOut } from '#hooks/useSignOut'

import type { AuthorLabel } from '../lib/author'

export const LAUNCH_COMPOSER_ID = 'field-composer'

/**
 * The app frame from the OpenDesign home: a navigation rail on the left (a
 * bottom bar on phones), the stream in the middle, and a side panel on wide
 * screens. Only Field is built; the other destinations say so plainly.
 */
export function FieldShell({ you, panel, children }: { you: AuthorLabel & { email: string }; panel: ReactNode; children: ReactNode }) {
  const signOut = useSignOut()
  const focusComposer = () => document.getElementById(LAUNCH_COMPOSER_ID)?.focus()

  return (
    <div className="h-dvh overflow-hidden bg-shell">
      <a
        href="#field-feed"
        className="fixed top-4 left-4 z-50 -translate-y-[200%] rounded-md bg-primary px-4 py-3 font-semibold text-primary-foreground focus-visible:translate-y-0"
      >
        Skip to the launches
      </a>

      <div className="mx-auto grid h-full max-w-[96rem] grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] px-4 pb-[calc(4rem+env(safe-area-inset-bottom))] md:grid-cols-[14rem_minmax(0,1fr)] md:gap-x-[clamp(1.5rem,3vw,3rem)] md:pr-[clamp(1.5rem,3vw,3rem)] md:pb-0 md:pl-0 min-[68rem]:grid-cols-[14rem_minmax(0,1fr)_minmax(15rem,18rem)]">
        <header className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-rail px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] md:static md:flex md:min-h-0 md:flex-col md:gap-6 md:overflow-y-auto md:border-t-0 md:border-r md:px-4 md:py-6">
          <div className="hidden min-h-11 items-center md:flex">
            <OrbitMark byline />
          </div>

          <nav aria-label="Main" className="grid grid-cols-5 gap-1 md:grid-cols-1">
            <NavItem current label="Field" icon={<FieldIcon />} />
            <NavItem soon label="Activity" icon={<BellIcon />} />
            <NavItem soon desktopOnly label="Messages" icon={<MessageSquareIcon />} />
            <NavItem soon label="People" icon={<UsersRoundIcon />} />
            <NavItem soon label="Communities" icon={<UsersIcon />} />
            <NavItem mobileOnly label="Launch" icon={<PlusIcon />} onClick={focusComposer} />
          </nav>

          <Button
            variant="outline"
            className="hidden h-11 border-border bg-transparent font-semibold md:inline-flex"
            onClick={focusComposer}
          >
            <PlusIcon />
            Launch
          </Button>

          <div className="mt-auto hidden items-center gap-2 rounded-md border border-border p-2 md:flex">
            <Monogram size="sm" initials={you.initials} />
            <span className="grid min-w-0 flex-1 text-sm">
              <span className="truncate font-semibold">{you.name}</span>
              <span className="truncate font-mono text-xs text-muted-foreground">{you.email}</span>
            </span>
            <Button
              variant="ghost"
              size="icon"
              className="size-9 shrink-0 text-muted-foreground hover:text-foreground"
              aria-label="Sign out"
              onClick={() => signOut.mutate()}
              disabled={signOut.isPending}
            >
              {signOut.isPending ? <Spinner /> : <LogOutIcon />}
            </Button>
          </div>
        </header>

        <main
          aria-labelledby="field-title"
          className="grid min-h-0 w-full max-w-[46rem] min-w-0 grid-rows-[auto_auto_minmax(0,1fr)] justify-self-center pt-6 md:pt-8"
        >
          {children}
        </main>

        <aside
          aria-label="Discussions, activity and communities"
          className="hidden min-h-0 content-start gap-6 overflow-y-auto overscroll-y-contain px-1 pt-8 pb-6 min-[68rem]:grid"
        >
          {panel}
        </aside>
      </div>
    </div>
  )
}

function NavItem({
  label,
  icon,
  current = false,
  soon = false,
  desktopOnly = false,
  mobileOnly = false,
  onClick,
}: {
  label: string
  icon: ReactNode
  current?: boolean
  soon?: boolean
  desktopOnly?: boolean
  mobileOnly?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      aria-current={current ? 'page' : undefined}
      aria-disabled={soon || undefined}
      aria-label={soon ? `${label}, coming soon` : undefined}
      title={soon ? 'Coming soon' : undefined}
      onClick={soon ? undefined : onClick}
      className={cn(
        'relative flex min-h-13 flex-col items-center justify-center gap-1 rounded-md border border-transparent text-[0.6875rem] font-semibold text-muted-foreground transition-colors md:min-h-11 md:flex-row md:justify-start md:gap-3 md:px-3 md:text-sm [&_svg]:size-[1.125rem] [&_svg]:shrink-0',
        current && 'border-border bg-raised text-foreground',
        soon ? 'cursor-default opacity-70' : 'hover:bg-accent hover:text-foreground',
        desktopOnly && 'hidden md:flex',
        mobileOnly && 'md:hidden',
      )}
    >
      {icon}
      <span>{label}</span>
      {soon && (
        <span className="ml-auto hidden rounded-sm bg-accent px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground md:inline">
          soon
        </span>
      )}
    </button>
  )
}

/** Field: a body and the lines of pull around it. */
function FieldIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      <circle cx="12" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2.5 2.5" />
    </svg>
  )
}
