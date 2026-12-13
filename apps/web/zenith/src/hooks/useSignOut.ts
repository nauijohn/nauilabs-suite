import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { signOut } from '#services/auth.service'

/**
 * Signs out and goes back to browsing, which needs no account. Local state is
 * cleared even if the request fails: the next person on this browser must not
 * see the last one's trips.
 */
export function useSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    ...signOut(),
    onSettled: async () => {
      queryClient.clear()
      await navigate({ to: '/', replace: true })
    },
  })
}
