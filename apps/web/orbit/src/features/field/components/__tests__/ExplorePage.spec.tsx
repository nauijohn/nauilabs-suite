import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'
import { getSession } from '#services/auth.service'
import type { Launch } from '#services/launches.service'
import { planetKeys } from '#services/planets.service'

import { ExplorePage } from '../ExplorePage'

vi.mock('#apis/orbit.api', () => ({ orbitApi: { get: vi.fn<(url: string, config?: unknown) => Promise<unknown>>() } }))
vi.mock('@nauilabs/ui/hooks/use-mobile', () => ({ useIsMobile: () => false }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, params, search: _search, ...rest }: { children: ReactNode; to: string; params?: Record<string, string>; search?: unknown }) => (
    <a href={Object.entries(params ?? {}).reduce((path, [key, value]) => path.replace('$' + key, value), to)} {...rest}>
      {children}
    </a>
  ),
}))

const launch = (id: string, content: string): Launch => ({
  id,
  planetId: 'u9',
  parentId: null,
  content,
  resonances: 0,
  resonatedByMe: false,
  echoes: 0,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: 'june', displayName: 'June' },
  createdAt: new Date().toISOString(),
})

function renderPage(props: Partial<ComponentProps<typeof ExplorePage>> = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(getSession().queryKey, { id: 'u1', email: 'imani@b.co' } as never)
  client.setQueryData(planetKeys.me(), {
    userId: 'u1',
    handle: 'imani',
    displayName: 'Imani',
    bio: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    satellites: 0,
    orbiting: 0,
    orbitedByMe: false,
    orbitsMe: false,
  })
  const onTab = vi.fn<(tab: string) => void>()
  const view = render(
    <QueryClientProvider client={client}>
      <ExplorePage tab={undefined} onTab={onTab} people={<p>the people search</p>} {...props} />
    </QueryClientProvider>,
  )
  return { ...view, onTab }
}

beforeEach(() => {
  vi.mocked(orbitApi.get).mockReset()
  vi.mocked(orbitApi.get).mockResolvedValue({ data: [] })
})

describe('ExplorePage', () => {
  it('opens on what is trending', async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [launch('a', 'Tides tonight')] })
    renderPage()
    expect(await screen.findByText('Tides tonight')).toBeTruthy()
    expect(orbitApi.get).toHaveBeenCalledWith('/launches', { params: { window: '30d', sort: 'trending' } })
    expect(screen.getByRole('feed', { name: 'Trending launches' })).toBeTruthy()
  })

  it('shows the newest launches on Latest', async () => {
    renderPage({ tab: 'latest' })
    await waitFor(() => expect(orbitApi.get).toHaveBeenCalledWith('/launches', { params: { window: '30d', sort: 'latest' } }))
    expect(screen.getByRole('feed', { name: 'Latest launches' })).toBeTruthy()
  })

  it('shows the people search on People, and asks for no launches', () => {
    renderPage({ tab: 'people' })
    expect(screen.getByText('the people search')).toBeTruthy()
    expect(screen.queryByRole('feed')).toBeNull()
    expect(orbitApi.get).not.toHaveBeenCalled()
  })

  it('changes tab from the tab bar', () => {
    const { onTab } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Latest' }))
    expect(onTab).toHaveBeenLastCalledWith('latest')
  })

  it('says so when nobody has launched lately', async () => {
    renderPage()
    expect(await screen.findByText('Nothing launched in the last 30 days. Be the first.')).toBeTruthy()
  })

  it('says the feed didn’t load, and tries again', async () => {
    vi.mocked(orbitApi.get).mockRejectedValueOnce(new Error('down'))
    renderPage()
    expect(await screen.findByText('Explore didn’t load')).toBeTruthy()
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [launch('a', 'Back again')] })
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Back again')).toBeTruthy()
  })
})
