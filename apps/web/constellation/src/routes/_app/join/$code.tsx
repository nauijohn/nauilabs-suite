import { createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'

import { JoinPage } from '#features/boards/components/JoinPage'
import { getInvite } from '#services/boards.service'

/** An invite link. Signed-out visitors are sent to sign in first and come back to it. */
export const Route = createFileRoute('/_app/join/$code')({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(getInvite(params.code))
  },
  component: function Page() {
    const { code } = Route.useParams()
    const navigate = Route.useNavigate()
    const onJoined = useCallback((boardId: string) => navigate({ to: '/boards/$boardId', params: { boardId }, replace: true }), [navigate])
    return <JoinPage code={code} onJoined={onJoined} />
  },
})
