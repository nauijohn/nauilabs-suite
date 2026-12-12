import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'

import { getSession } from '#services/auth.service'

/** Everything behind sign-in. Visitors go to /sign-in and come back here afterwards. */
export const Route = createFileRoute('/_authenticated')({
  beforeLoad: async ({ context, location }) => {
    const user = await context.queryClient.ensureQueryData(getSession())
    if (!user) throw redirect({ to: '/sign-in', search: { redirect: location.href }, replace: true })
  },
  component: Outlet,
})
