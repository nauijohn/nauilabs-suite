import { Button } from '@nauilabs/ui/components/button'
import { Spinner } from '@nauilabs/ui/components/spinner'
import { useSuspenseQuery } from '@tanstack/react-query'
import { DateTime } from 'effect'

import { useSignOut } from '#hooks/useSignOut'
import { getSession } from '#services/auth.service'

/** Placeholder home until the feed lands: proves the session round-trip. */
export function HomePage() {
  const { data: user } = useSuspenseQuery(getSession())
  const signOut = useSignOut()

  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col gap-8 px-6 py-16">
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-3xl">Tangent</h1>
        <Button variant="outline" onClick={() => signOut.mutate()} disabled={signOut.isPending}>
          {signOut.isPending && <Spinner />}
          Sign out
        </Button>
      </header>
      {user && (
        <p className="text-muted-foreground">
          Signed in as <span className="font-medium text-foreground">{user.email}</span>
          <span className="block font-mono text-xs">
            since {DateTime.formatIsoDate(user.createdAt)}
            {user.emailVerifiedAt === null ? ' · email not verified yet' : ''}
          </span>
        </p>
      )}
    </main>
  )
}
