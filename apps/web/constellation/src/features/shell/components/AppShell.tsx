import { Button } from '@nauilabs/ui/components/button'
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
import { Link } from '@tanstack/react-router'
import { LayoutGridIcon, LogOutIcon, UserRoundIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { ConstellationMark } from '#components/ConstellationMark'
import { useSignOut } from '#hooks/useSignOut'
import { getSession } from '#services/auth.service'

/**
 * The frame around every signed-in page: a slim top bar, and the rest of the
 * window for the page. A board fills that space and scrolls inside itself.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const session = useQuery(getSession())
  return (
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
          <ConstellationMark className="size-7" />
          <span className="font-display text-lg font-semibold">Constellation</span>
        </Link>
        {session.data && <AccountMenu email={session.data.email} />}
      </header>
      <main className="flex min-h-0 flex-1 flex-col">{children}</main>
    </div>
  )
}

function AccountMenu({ email }: { email: string }) {
  const signOut = useSignOut()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" size="icon" className="rounded-full" aria-label="Your account" />}>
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
          <DropdownMenuItem className="min-h-9" render={<Link to="/" />}>
            <LayoutGridIcon />
            Your boards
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
