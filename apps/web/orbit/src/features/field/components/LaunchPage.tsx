import { buttonVariants } from '@nauilabs/ui/components/button'
import { cn } from '@nauilabs/ui/lib/utils'
import { Link } from '@tanstack/react-router'
import { ArrowLeftIcon } from 'lucide-react'

import { EchoThread } from './EchoThread'

/** A launch's own page: the conversation, full width. The link people share, and where phones go. */
export function LaunchPage({ launchId, onLaunchDeleted }: { launchId: string; onLaunchDeleted: () => void }) {
  return (
    <div className="mx-auto grid h-full min-h-0 w-full max-w-[46rem] grid-rows-[auto_minmax(0,1fr)] px-4 md:px-8">
      <header className="grid gap-3 pt-5 pb-4 md:pt-8">
        <Link to="/" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), '-ml-2 w-fit gap-1.5 text-muted-foreground')}>
          <ArrowLeftIcon className="size-4" />
          Field
        </Link>
        <h1 className="text-[clamp(1.75rem,1.4rem+1vw,2.25rem)] leading-none font-bold tracking-[-0.045em]">Echoes</h1>
      </header>
      <div className="-mx-2 min-h-0 overflow-y-auto overscroll-y-contain px-2 pb-8">
        <EchoThread launchId={launchId} onLaunchDeleted={onLaunchDeleted} />
      </div>
    </div>
  )
}
