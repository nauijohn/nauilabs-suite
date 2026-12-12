import { createFileRoute } from '@tanstack/react-router'

import { FieldPage } from '#features/field/components/FieldPage'

/** The Field. `?zoom=` keeps the zoom level across reloads and back/forward; FieldPage reads it. */
export const Route = createFileRoute('/_authenticated/')({
  validateSearch: (search: Record<string, unknown>): { zoom?: string } => ({
    zoom: typeof search.zoom === 'string' ? search.zoom : undefined,
  }),
  component: function Page() {
    const { zoom } = Route.useSearch()
    const navigate = Route.useNavigate()
    return (
      <FieldPage zoom={zoom} onZoom={(next) => navigate({ search: next === '7d' ? {} : { zoom: next }, replace: true })} />
    )
  },
})
