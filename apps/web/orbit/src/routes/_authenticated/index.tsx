import { createFileRoute } from '@tanstack/react-router'

import { FieldPage } from '#features/field/components/FieldPage'

/** The Field: your own planet. `?launch=` opens that launch's conversation in the side panel. */
export const Route = createFileRoute('/_authenticated/')({
  validateSearch: (search: Record<string, unknown>): { launch?: string } => ({
    launch: typeof search.launch === 'string' && search.launch !== '' ? search.launch : undefined,
  }),
  component: function Page() {
    const { launch } = Route.useSearch()
    const navigate = Route.useNavigate()
    return (
      <FieldPage
        launch={launch}
        onOpenLaunch={(id) => navigate({ search: { launch: id } })}
        onCloseLaunch={() => navigate({ search: {} })}
      />
    )
  },
})
