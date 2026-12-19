import { createFileRoute, redirect } from '@tanstack/react-router'

/** Observe became Explore's People tab. Old links and bookmarks land there, search and all. */
export const Route = createFileRoute('/_authenticated/observe')({
  validateSearch: (search: Record<string, unknown>): { q?: string } => ({
    q: typeof search.q === 'string' && search.q.trim() !== '' ? search.q : undefined,
  }),
  beforeLoad: ({ search }) => {
    throw redirect({ to: '/explore', search: { tab: 'people', q: search.q }, replace: true })
  },
})
