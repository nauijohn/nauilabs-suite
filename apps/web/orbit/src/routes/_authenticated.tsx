import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

import { AppShell } from '#features/shell/components/AppShell'
import { getSession } from '#services/auth.service'
import { getMyProfile } from '#services/profiles.service'

/**
 * Everything behind sign-in. Visitors go to /sign-in and come back here
 * afterwards. Signed-in people without a planet go to /setup first; people
 * who have one never see /setup.
 */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.ensureQueryData(getSession())
    if (!user) throw redirect({ to: '/sign-in', search: { redirect: location.href }, replace: true })

    const planet = await context.queryClient.ensureQueryData(getMyProfile())
    const onSetup = location.pathname === '/setup'
    if (!planet && !onSetup) throw redirect({ to: '/setup', search: { redirect: location.href }, replace: true })
    if (planet && onSetup) throw redirect({ to: '/', replace: true })
  },
  component: Authenticated,
})

function Authenticated() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}
