import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'
import { getSession } from '#services/auth.service'
import type { Launch } from '#services/launches.service'
import { planetKeys } from '#services/planets.service'

import { ExplorePage } from '../ExplorePage'

vi.mock('#apis/orbit.api', () => ({
  orbitApi: { get: vi.fn<(url: string, config?: unknown) => Promise<unknown>>(), post: vi.fn<() => Promise<unknown>>() },
}))
vi.mock('@nauilabs/ui/hooks/use-mobile', () => ({ useIsMobile: () => false }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, params, search: _search, ...rest }: { children: ReactNode; to: string; params?: Record<string, string>; search?: unknown }) => (
    <a href={Object.entries(params ?? {}).reduce((path, [key, value]) => path.replace('$' + key, value), to)} {...rest}>
      {children}
    </a>
  ),
}))

const launch = (id: string, content: string, more: Partial<Launch> = {}): Launch => ({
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
  ...more,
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
      <ExplorePage tab={undefined} onTab={onTab} people={<p>the people search</p>} suggestions={<p>people to orbit</p>} {...props} />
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
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [launch('a', 'Just now')] })
    renderPage({ tab: 'latest' })
    expect(await screen.findByRole('feed', { name: 'Latest launches' })).toBeTruthy()
    expect(orbitApi.get).toHaveBeenCalledWith('/launches', { params: { window: '30d', sort: 'latest' } })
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

  it('has the composer at the top of the feed, so you can launch from here', async () => {
    renderPage()
    expect(screen.getByPlaceholderText('What’s on your mind?')).toBeTruthy()
  })

  it('numbers what is trending, and tells a screen reader each launch’s place in the feed', async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [launch('a', 'First'), launch('b', 'Second')] })
    renderPage()
    const first = (await screen.findByText('First')).closest('article')!
    expect(within(first).getByText('1')).toBeTruthy()
    expect(first.getAttribute('aria-posinset')).toBe('1')
    expect(first.getAttribute('aria-setsize')).toBe('2')
    expect(within(screen.getByText('Second').closest('article')!).getByText('2')).toBeTruthy()
  })

  it('does not number Latest: newest first is not a ranking', async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [launch('a', 'First')] })
    renderPage({ tab: 'latest' })
    const first = (await screen.findByText('First')).closest('article')!
    expect(first.querySelector('[data-rank]')).toBeNull()
  })

  it('puts resonance in a column of its own on each launch, still named for what it does', async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [launch('a', 'First', { resonances: 12 })] })
    renderPage()
    // The side rail names it too once it has resonance, so look inside the feed.
    const first = within(await screen.findByRole('feed')).getByText('First').closest('article')!
    const rail = first.querySelector('[data-resonance-rail]')!
    expect(within(rail as HTMLElement).getByRole('button', { name: 'Resonate, 12 so far' })).toBeTruthy()
  })

  it('has a side rail with people to orbit and the discussions drawing the most resonance', async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [launch('hot', 'Tides tonight', { resonances: 3 }), launch('b', 'Quiet one')] })
    renderPage()
    const rail = screen.getByRole('complementary', { name: 'People and discussions' })
    expect(within(rail).getByText('people to orbit')).toBeTruthy()
    const link = await within(rail).findByRole('link', { name: /Tides tonight/ })
    expect(link.getAttribute('href')).toBe('#launch-hot')
  })

  it('leaves the suggestions out on People, where the search already lists people', () => {
    renderPage({ tab: 'people' })
    expect(screen.queryByText('people to orbit')).toBeNull()
  })

  it('keeps the status messages out of the feed itself, which holds only launches', async () => {
    renderPage()
    expect((await screen.findByText('Nothing launched in the last 30 days. Be the first.')).closest('[role=feed]')).toBeNull()
  })

  it('stretches the composer across the feed, instead of the Field’s small pill', () => {
    const { container } = renderPage()
    expect(container.querySelector('[data-island]')!.className).not.toContain('max-w-80')
  })

  it('keeps a launch nobody has echoed short: the echo box opens with its conversation', async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [launch('a', 'Quiet one'), launch('b', 'Busy one', { echoes: 2 })] })
    renderPage()
    const quiet = (await screen.findByText('Quiet one')).closest('article')!
    expect(within(quiet).queryByPlaceholderText('Add an echo…')).toBeNull()
    expect(within(quiet).getByRole('link', { name: /Echo/ }).textContent).toContain('Echo')
    expect(within(screen.getByText('Busy one').closest('article')!).getByPlaceholderText('Add an echo…')).toBeTruthy()
  })
})
