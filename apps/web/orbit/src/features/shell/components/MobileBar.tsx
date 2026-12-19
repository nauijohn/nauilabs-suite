import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { cn } from '@nauilabs/ui/lib/utils'
import { Link, useLocation } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-react'

import { DESTINATIONS, focusComposer, isHere } from './navigation'

const item =
  'h-13 flex-col gap-1 rounded-md px-0 text-[0.6875rem] font-semibold text-muted-foreground [&_svg:not([class*=size-])]:size-[1.125rem]'

/** Phones: the same destinations as the top bar's tabs, as a glass bar under the thumb. */
export function MobileBar() {
  const pathname = useLocation({ select: (location) => location.pathname })

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 gap-1 border-t border-glass-edge bg-espresso/70 px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] backdrop-blur-2xl md:hidden"
    >
      {DESTINATIONS.filter((destination) => !destination.desktopOnly).map(({ label, icon, to, within }) =>
        to ? (
          <Link
            key={label}
            to={to}
            className={cn(
              buttonVariants({ variant: 'ghost' }),
              item,
              isHere({ label, icon, to, within }, pathname) && 'bg-glass-field text-foreground shadow-[inset_0_2px_0_var(--bronze)]',
            )}
          >
            {icon}
            {label}
          </Link>
        ) : (
          <Button
            key={label}
            variant="ghost"
            aria-disabled
            aria-label={`${label}, coming soon`}
            className={cn(item, 'cursor-default opacity-60 hover:bg-transparent hover:text-muted-foreground dark:hover:bg-transparent')}
          >
            {icon}
            {label}
          </Button>
        ),
      )}
      <Button variant="ghost" className={cn(item, 'text-foreground')} onClick={focusComposer}>
        <PlusIcon />
        Launch
      </Button>
    </nav>
  )
}
