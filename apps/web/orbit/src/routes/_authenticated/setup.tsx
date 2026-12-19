import { createFileRoute } from '@tanstack/react-router'

import { PlanetSetupPage } from '#features/auth/components/PlanetSetupPage'

/** Set up your planet. Reached from the guard in `_authenticated`, or from sign-up when the handle step failed. */
export const Route = createFileRoute('/_authenticated/setup')({
  validateSearch: (search: Record<string, unknown>): { handle?: string; displayName?: string; redirect?: string } => ({
    handle: typeof search.handle === 'string' ? search.handle : undefined,
    displayName: typeof search.displayName === 'string' ? search.displayName : undefined,
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  component: function Page() {
    const { handle, displayName, redirect } = Route.useSearch()
    return <PlanetSetupPage initialHandle={handle} initialDisplayName={displayName} redirect={redirect} />
  },
})
