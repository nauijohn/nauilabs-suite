import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@nauilabs/ui/components/dropdown-menu'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import { LogOutIcon, TicketIcon, UserRoundIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { ZenithMark } from '#components/ZenithMark'
import { useSignOut } from '#hooks/useSignOut'
import { getSession } from '#services/auth.service'

/** The frame around every page but sign-in and sign-up: the top bar, the page, and the small print. */
export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 sm:px-6">{children}</main>
      <footer className="border-t border-border">
        <p className="mx-auto max-w-6xl px-4 py-6 text-sm text-muted-foreground sm:px-6">
          Zenith is a portfolio project by NauiLabs. The stays are invented, the regions are real, and no payment is ever taken.
        </p>
      </footer>
    </div>
  )
}

function SiteHeader() {
  const session = useQuery(getSession())
  const href = useLocation({ select: (location) => location.href })
  const user = session.data

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <ZenithMark className="size-7" />
          <span className="font-display text-xl">Zenith</span>
        </Link>

        <nav aria-label="Main" className="flex items-center gap-1">
          <Link
            to="/"
            activeOptions={{ exact: true, includeSearch: false }}
            className={buttonVariants({ variant: 'ghost', className: 'aria-[current=page]:bg-muted' })}
          >
            Stays
          </Link>
          {user && (
            <Link to="/trips" className={buttonVariants({ variant: 'ghost', className: 'aria-[current=page]:bg-muted' })}>
              Trips
            </Link>
          )}
          {session.isPending ? null : user ? (
            <AccountMenu email={user.email} />
          ) : (
            <Link to="/sign-in" search={{ redirect: href }} className={buttonVariants({ variant: 'outline', className: 'ml-2' })}>
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  )
}

function AccountMenu({ email }: { email: string }) {
  const signOut = useSignOut()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="icon" className="ml-2 rounded-full" aria-label="Your account" />}>
        <UserRoundIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="grid gap-0.5 py-1.5">
            <span className="text-xs text-muted-foreground">Signed in as</span>
            <span className="truncate font-mono text-xs text-foreground">{email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem className="min-h-9" render={<Link to="/trips" />}>
            <TicketIcon />
            Your trips
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-9" closeOnClick={false} disabled={signOut.isPending} onClick={() => signOut.mutate()}>
            {signOut.isPending ? <Spinner /> : <LogOutIcon />}
            {signOut.isPending ? 'Signing out…' : 'Sign out'}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
