import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { signOut } from '#services/auth.service'

/**
 * Signs out. Local state is cleared even if the request fails: the server
 * session is gone or about to expire, and the next person on this browser
 * must not see the last one's cached data.
 */
export function useSignOut() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()

  return useMutation({
    ...signOut(),
    onSettled: async () => {
      queryClient.clear()
      await navigate({ to: '/sign-in', replace: true })
    },
  })
}
