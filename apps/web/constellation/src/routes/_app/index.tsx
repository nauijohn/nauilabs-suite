import { createFileRoute } from '@tanstack/react-router'

import { BoardsPage } from '#features/boards/components/BoardsPage'
import { getBoards } from '#services/boards.service'

export const Route = createFileRoute('/_app/')({
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(getBoards())
  },
  component: function Page() {
    const navigate = Route.useNavigate()
    return <BoardsPage onOpen={(boardId) => navigate({ to: '/boards/$boardId', params: { boardId } })} />
  },
})
