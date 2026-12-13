import { createFileRoute, Outlet } from '@tanstack/react-router'

import { SiteShell } from '#features/shell/components/SiteShell'
import { getSession } from '#services/auth.service'

/** Every page with the top bar. Browsing is public, so the session is warmed here but nothing waits on it. */
export const Route = createFileRoute('/_site')({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(getSession())
  },
  component: () => (
    <SiteShell>
      <Outlet />
    </SiteShell>
  ),
})
