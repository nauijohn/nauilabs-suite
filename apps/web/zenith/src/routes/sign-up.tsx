import { createFileRoute, redirect } from '@tanstack/react-router'

import { AuthForm } from '#features/auth/components/AuthForm'
import { safeRedirect } from '#lib/safe-redirect'
import { getSession } from '#services/auth.service'

export const Route = createFileRoute('/sign-up')({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => ({
    redirect: typeof search.redirect === 'string' ? search.redirect : undefined,
  }),
  // Already signed in: go where they were headed.
  beforeLoad: async ({ context, search }) => {
    const user = await context.queryClient.ensureQueryData(getSession())
    if (user) throw redirect({ href: safeRedirect(search.redirect), replace: true })
  },
  component: function Page() {
    const { redirect } = Route.useSearch()
    return <AuthForm mode="sign-up" redirect={redirect} />
  },
})
