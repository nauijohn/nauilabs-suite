import { BellIcon, MessageSquareIcon, UsersIcon, UsersRoundIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { LAUNCH_COMPOSER_ID } from '#lib/composer'

export interface Destination {
  readonly label: string
  readonly icon: ReactNode
  /** Built destinations have a path. The rest say "soon" instead of going nowhere. */
  readonly to?: '/'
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

/** Where the app can take you. Only Field is built; the others say so plainly. */
export const DESTINATIONS: ReadonlyArray<Destination> = [
  { label: 'Field', icon: <FieldIcon />, to: '/' },
  { label: 'Activity', icon: <BellIcon /> },
  { label: 'Messages', icon: <MessageSquareIcon />, desktopOnly: true },
  { label: 'People', icon: <UsersRoundIcon /> },
  { label: 'Communities', icon: <UsersIcon /> },
]

/** Sends the cursor to the launch composer. */
export function focusComposer() {
  document.getElementById(LAUNCH_COMPOSER_ID)?.focus()
}
