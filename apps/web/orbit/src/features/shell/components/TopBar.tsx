import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { cn } from '@nauilabs/ui/lib/utils'
import { Link, useLocation } from '@tanstack/react-router'

import { Monogram } from '#components/Monogram'
import { OrbitMark } from '#components/OrbitMark'

import { DESTINATIONS, isHere } from './navigation'
import { UserMenu, type You } from './UserMenu'

const tab =
  'h-10 gap-2 px-3 text-sm font-semibold text-muted-foreground hover:bg-glass-hover hover:text-foreground dark:hover:bg-glass-hover [&_svg:not([class*=size-])]:size-4'

/** Tablets have room for the words or the pictures, not both: the words stay. */
const ICON = 'hidden lg:contents'

/**
 * The bar across the top of every signed-in page: Orbit's mark, the
 * destinations as tabs, and the account menu, on one floating glass card.
 *
 * The tabs are links, not an ARIA tablist: each goes to a page of its own,
 * and the current one says so with `aria-current`. On phones the bar keeps
 * only the mark and the account; the destinations are in MobileBar, under
 * the thumb.
 */
export function TopBar({ you }: { you: You }) {
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <header className="relative z-30 shrink-0 px-3 pt-3 md:px-4">
      <div className="glass flex h-14 items-center justify-between gap-2 rounded-xl px-3 md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link to="/" aria-label="Orbit, to the Field" className="justify-self-start rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <OrbitMark />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {DESTINATIONS.map((destination) => {
            const { label, icon, to } = destination
            if (!to) {
              return (
                <Button
                  key={label}
                  variant="ghost"
                  aria-disabled
                  aria-label={`${label}, coming soon`}
                  className={cn(tab, 'cursor-default opacity-60 hover:bg-transparent hover:text-muted-foreground dark:hover:bg-transparent')}
                >
                  <span className={ICON}>{icon}</span>
                  {label}
                  <span data-soon className="font-mono text-[0.625rem] font-normal">soon</span>
                </Button>
              )
            }
            const here = isHere(destination, pathname)
            return (
              <Link
                key={label}
                to={to}
                // Without this the router calls "/" current on every page under it.
                activeOptions={{ exact: true }}
                aria-current={here ? 'page' : undefined}
                className={cn(
                  buttonVariants({ variant: 'ghost' }),
                  tab,
                  here && 'bg-glass-field text-foreground shadow-[inset_0_-2px_0_var(--bronze)]',
                )}
              >
                <span className={ICON}>{icon}</span>
                {label}
              </Link>
            )
          })}
        </nav>

        <UserMenu
          you={you}
          side="bottom"
          trigger={
            <Button
              variant="ghost"
              aria-label={`Account: ${you.name}`}
              className="h-11 max-w-56 gap-2.5 justify-self-end rounded-full px-1.5 hover:bg-glass-hover xl:rounded-md xl:pr-3 dark:hover:bg-glass-hover"
            />
          }
        >
          <Monogram size="sm" tone={you.tone} initials={you.initials} />
          <span className="hidden min-w-0 text-left leading-tight xl:grid">
            <span className="truncate text-sm font-semibold">{you.name}</span>
            <span className="truncate font-mono text-xs font-normal text-muted-foreground">{you.handle}</span>
          </span>
        </UserMenu>
      </div>
    </header>
  )
}
