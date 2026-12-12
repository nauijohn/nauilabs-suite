import { BellIcon, MessageSquareIcon, TelescopeIcon, UsersIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { LAUNCH_COMPOSER_ID } from '#lib/composer'

export interface Destination {
  readonly label: string
  readonly icon: ReactNode
  /** Built destinations have a path. The rest say "soon" instead of going nowhere. */
  readonly to?: '/' | '/observe'
  /** Other paths that count as being here: a planet's profile is part of Observe. */
  readonly within?: string
  /** Left out of the phone bar, which only has room for four and the Launch button. */
  readonly desktopOnly?: boolean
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

/** Where the app can take you. Field and Observe are built; the others say so plainly. */
export const DESTINATIONS: ReadonlyArray<Destination> = [
  { label: 'Field', icon: <FieldIcon />, to: '/' },
  { label: 'Activity', icon: <BellIcon /> },
  { label: 'Messages', icon: <MessageSquareIcon />, desktopOnly: true },
  { label: 'Observe', icon: <TelescopeIcon />, to: '/observe', within: '/planets/' },
  { label: 'Communities', icon: <UsersIcon /> },
]

/** Whether you're at this destination now. */
export const isHere = (destination: Destination, pathname: string) =>
  pathname === destination.to || (destination.within !== undefined && pathname.startsWith(destination.within))

/** Sends the cursor to the launch composer. */
export function focusComposer() {
  document.getElementById(LAUNCH_COMPOSER_ID)?.focus()
}
