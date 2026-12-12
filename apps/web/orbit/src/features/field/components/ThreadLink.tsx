import { useIsMobile } from '@nauilabs/ui/hooks/use-mobile'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'

/** Opens a launch's conversation: the side panel over the Field, or its own page on phones. */
export function ThreadLink({ launchId, className, children }: { launchId: string; className?: string; children: ReactNode }) {
  const isMobile = useIsMobile()
  return isMobile ? (
    <Link to="/launches/$launchId" params={{ launchId }} className={className}>
      {children}
    </Link>
  ) : (
    <Link to="/" search={(prev) => ({ ...prev, launch: launchId })} className={className}>
      {children}
    </Link>
  )
}
