import { createFileRoute } from '@tanstack/react-router'

import { LaunchPage } from '#features/field/components/LaunchPage'

/** A launch's own page: its conversation. Deleting the launch here goes back to the Field. */
export const Route = createFileRoute('/_authenticated/launches/$launchId')({
  component: function Page() {
    const { launchId } = Route.useParams()
    const navigate = Route.useNavigate()
    return <LaunchPage launchId={launchId} onLaunchDeleted={() => navigate({ to: '/', replace: true })} />
  },
})
