import { buttonVariants } from '@nauilabs/ui/components/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@nauilabs/ui/components/sheet'
import { cn } from '@nauilabs/ui/lib/utils'
import { Link } from '@tanstack/react-router'
import { ArrowUpRightIcon } from 'lucide-react'

import { EchoThread } from './EchoThread'

/**
 * The conversation on a launch, in a panel over the Field so you keep your
 * place. "Open" goes to the launch's own page, which is the link to share.
 */
export function LaunchSheet({ launchId, onClose }: { launchId: string | undefined; onClose: () => void }) {
  return (
    <Sheet open={launchId !== undefined} onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="glass w-full gap-0 border-glass-line sm:max-w-md">
        <SheetHeader className="flex-row items-center justify-between gap-3 border-b border-glass-line pr-14">
          <div className="grid gap-0.5">
            <SheetTitle className="font-display text-xl font-semibold tracking-[-0.02em]">Echoes</SheetTitle>
            <SheetDescription className="sr-only">The launch and what people echoed back.</SheetDescription>
          </div>
          {launchId && (
            <Link
              to="/launches/$launchId"
              params={{ launchId }}
              className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'gap-1.5 text-muted-foreground hover:text-foreground')}
            >
              Open
              <ArrowUpRightIcon className="size-4" />
            </Link>
          )}
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain p-4">
          {launchId && <EchoThread launchId={launchId} onLaunchDeleted={onClose} />}
        </div>
      </SheetContent>
    </Sheet>
  )
}
