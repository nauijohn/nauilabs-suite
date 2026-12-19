import { Alert, AlertDescription, AlertTitle } from '@nauilabs/ui/components/alert'
import { Button, buttonVariants } from '@nauilabs/ui/components/button'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import type { QueryClient } from '@tanstack/react-query'
import { createRootRouteWithContext, Link, Outlet, useRouter } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/react-router-devtools'
import { CircleAlertIcon } from 'lucide-react'

import { isUnreachable } from '#lib/api-error'

export const Route = createRootRouteWithContext<{
  queryClient: QueryClient
}>()({
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RouteError,
})

function RootComponent() {
  return (
    <>
      <Outlet />
      <ReactQueryDevtools buttonPosition="bottom-left" />
      <TanStackRouterDevtools position="bottom-right" />
    </>
  )
}

function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <h1 className="text-3xl">Page not found</h1>
      <p className="text-muted-foreground">This page doesn’t exist, or it moved.</p>
      <Link to="/" className={buttonVariants({ variant: 'outline', className: 'w-fit' })}>
        Go home
      </Link>
    </main>
  )
}

function RouteError({ error }: { error: unknown }) {
  const router = useRouter()
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6">
      <Alert variant="destructive">
        <CircleAlertIcon />
        <AlertTitle>{isUnreachable(error) ? 'Can’t reach Constellation' : 'Something went wrong'}</AlertTitle>
        <AlertDescription>
          {isUnreachable(error) ? 'Check your connection, then try again.' : 'Try again in a moment.'}
        </AlertDescription>
      </Alert>
      <Button variant="outline" className="w-fit" onClick={() => router.invalidate()}>
        Try again
      </Button>
    </main>
  )
}
