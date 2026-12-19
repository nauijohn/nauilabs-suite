import { createFileRoute } from '@tanstack/react-router'
import { useCallback } from 'react'

import { BoardPage } from '#features/board/components/BoardPage'
import { getBoard } from '#services/boards.service'

export const Route = createFileRoute('/_app/boards/$boardId')({
  loader: ({ context, params }) => {
    void context.queryClient.prefetchQuery(getBoard(params.boardId))
  },
  component: function Page() {
    const { boardId } = Route.useParams()
    const navigate = Route.useNavigate()
    const onLeave = useCallback(() => navigate({ to: '/', replace: true }), [navigate])
    // Keyed by board: going from one board to another starts a fresh connection and fresh state.
    return <BoardPage key={boardId} boardId={boardId} onLeave={onLeave} />
  },
})
