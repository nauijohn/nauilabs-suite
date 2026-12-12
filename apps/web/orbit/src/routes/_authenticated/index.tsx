import { createFileRoute } from '@tanstack/react-router'

import { FieldPage } from '#features/field/components/FieldPage'

const text = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined)

/**
 * The Field. `?zoom=` keeps the zoom level across reloads and back/forward;
 * `?launch=` opens that launch's conversation in the side panel.
 */
export const Route = createFileRoute('/_authenticated/')({
  validateSearch: (search: Record<string, unknown>): { zoom?: string; launch?: string } => ({
    zoom: text(search.zoom),
    launch: text(search.launch),
  }),
  component: function Page() {
    const { zoom, launch } = Route.useSearch()
    const navigate = Route.useNavigate()
    return (
      <FieldPage
        zoom={zoom}
        onZoom={(next) => navigate({ search: (prev) => ({ ...prev, zoom: next === '7d' ? undefined : next }), replace: true })}
        launch={launch}
        onCloseLaunch={() => navigate({ search: (prev) => ({ ...prev, launch: undefined }) })}
      />
    )
  },
})
