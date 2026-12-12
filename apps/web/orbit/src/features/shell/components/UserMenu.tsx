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
import { LogOutIcon } from 'lucide-react'
import type { ComponentProps, ReactElement, ReactNode } from 'react'

import { useSignOut } from '#hooks/useSignOut'

export interface You {
  readonly name: string
  readonly handle: string
  readonly initials: string
  /** Your monogram's colour (see lib/author toneOf). */
  readonly tone: number
  readonly email: string
}

/**
 * The account menu. The caller supplies the element that opens it (a sidebar
 * row on wide screens, a monogram button on phones) and where the menu sits.
 */
export function UserMenu({
  you,
  trigger,
  children,
  side,
  align = 'end',
}: {
  you: You
  trigger: ReactElement
  children: ReactNode
  side: ComponentProps<typeof DropdownMenuContent>['side']
  align?: ComponentProps<typeof DropdownMenuContent>['align']
}) {
  const signOut = useSignOut()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={trigger}>{children}</DropdownMenuTrigger>
      <DropdownMenuContent side={side} align={align} sideOffset={8} className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="grid gap-0.5 py-1.5">
            <span className="truncate text-sm font-semibold text-foreground">{you.name}</span>
            <span className="truncate font-mono text-xs">{you.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            className="min-h-9"
            closeOnClick={false}
            disabled={signOut.isPending}
            onClick={() => signOut.mutate()}
          >
            {signOut.isPending ? <Spinner /> : <LogOutIcon />}
            {signOut.isPending ? 'Signing out…' : 'Sign out'}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
