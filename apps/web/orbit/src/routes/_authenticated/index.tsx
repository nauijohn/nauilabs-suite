import { createFileRoute } from '@tanstack/react-router'

import { FieldPage } from '#features/field/components/FieldPage'

const text = (value: unknown) => (typeof value === 'string' && value !== '' ? value : undefined)

/**
 * The Field. `?zoom=` keeps the zoom level across reloads and back/forward;
 * `?launch=` opens that launch's conversation in the side panel; `?view=map`
 * shows your planet as a map instead of the feed.
 */
export const Route = createFileRoute('/_authenticated/')({
  validateSearch: (search: Record<string, unknown>): { zoom?: string; launch?: string; view?: string } => ({
    zoom: text(search.zoom),
    view: text(search.view),
    launch: text(search.launch),
  }),
  component: function Page() {
    const { zoom, launch, view } = Route.useSearch()
    const navigate = Route.useNavigate()
    return (
      <FieldPage
        zoom={zoom}
        onZoom={(next) => navigate({ search: (prev) => ({ ...prev, zoom: next === '7d' ? undefined : next }), replace: true })}
        view={view}
        onView={(next) => navigate({ search: (prev) => ({ ...prev, view: next === 'map' ? 'map' : undefined }), replace: true })}
        launch={launch}
        onOpenLaunch={(id) => navigate({ search: (prev) => ({ ...prev, launch: id }) })}
        onCloseLaunch={() => navigate({ search: (prev) => ({ ...prev, launch: undefined }) })}
      />
    )
  },
})
