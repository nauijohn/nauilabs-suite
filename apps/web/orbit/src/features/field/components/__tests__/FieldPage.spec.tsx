import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import type { ComponentProps, ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'
import { getSession } from '#services/auth.service'
import type { Launch } from '#services/launches.service'
import { type Planet, planetKeys } from '#services/planets.service'

import { FieldPage } from '../FieldPage'

vi.mock('#apis/orbit.api', () => ({ orbitApi: { get: vi.fn<(url: string) => Promise<unknown>>() } }))
// jsdom has no matchMedia; the page is tested at desktop width.
vi.mock('@nauilabs/ui/hooks/use-mobile', () => ({ useIsMobile: () => false }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, params, search: _search, ...rest }: { children: ReactNode; to: string; params?: Record<string, string>; search?: unknown }) => (
    <a href={Object.entries(params ?? {}).reduce((path, [key, value]) => path.replace('$' + key, value), to)} {...rest}>
      {children}
    </a>
  ),
}))

const planet = (handle: string, more: Partial<Planet> = {}): Planet => ({
  userId: handle,
  handle,
  displayName: handle,
  bio: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  satellites: 0,
  orbiting: 0,
  orbitedByMe: false,
  orbitsMe: true,
  ...more,
})
const launch = (id: string, more: Partial<Launch> = {}): Launch => ({
  id,
  planetId: 'u1',
  parentId: null,
  content: `launch ${id}`,
  resonances: 0,
  resonatedByMe: false,
  echoes: 0,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: 'imani', displayName: 'Imani' },
  createdAt: new Date().toISOString(),
  ...more,
})

const SATELLITES = '/planets/handle/imani/satellites'
const LAUNCHES = '/planets/handle/imani/launches'

function notFound() {
  const response = { status: 404, data: {}, headers: {}, statusText: '', config: { headers: new AxiosHeaders() } } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

/** What the server answers, by path. A missing path is a 404. */
function serve(answers: Record<string, unknown>) {
  vi.mocked(orbitApi.get).mockImplementation((url: string) =>
    url in answers ? Promise.resolve({ data: answers[url] }) : Promise.reject(notFound()),
  )
}

function renderPage(props: Partial<ComponentProps<typeof FieldPage>> = {}, me: Partial<Planet> = {}) {
  const client = new QueryClient()
  client.setQueryData(getSession().queryKey, { id: 'u1', email: 'imani@b.co' } as never)
  client.setQueryData(planetKeys.me(), planet('imani', { userId: 'u1', displayName: 'Imani', ...me }))
  const handlers = {
    onZoom: vi.fn<(zoom: string) => void>(),
    onView: vi.fn<(view: 'list' | 'map') => void>(),
    onOpenLaunch: vi.fn<(id: string) => void>(),
    onCloseLaunch: vi.fn<() => void>(),
  }
  const view = render(
    <QueryClientProvider client={client}>
      <FieldPage zoom={undefined} view="list" launch={undefined} {...handlers} {...props} />
    </QueryClientProvider>,
  )
  return { ...view, ...handlers }
}

// Braces matter: a function returned from beforeEach is run as its cleanup, and the mock is a function.
beforeEach(() => {
  vi.mocked(orbitApi.get).mockReset()
})

describe('FieldPage, list and map', () => {
  it('shows the feed as a list, with no map', () => {
    serve({ '/launches': [] })
    const { container } = renderPage()
    expect(screen.getByRole('feed')).toBeTruthy()
    expect(container.querySelector('[data-map]')).toBeNull()
    expect(screen.getByPlaceholderText('What’s on your mind?')).toBeTruthy()
    expect(screen.getByRole('complementary')).toBeTruthy()
  })

  it('shows the map instead of the feed, and keeps the composer and side panel', async () => {
    serve({ '/launches': [], [SATELLITES]: [planet('ana')], [LAUNCHES]: [launch('a')] })
    const { container } = renderPage({ view: 'map' })
    await waitFor(() => expect(container.querySelector('[data-satellite="ana"]')).toBeTruthy())
    expect(container.querySelector('[data-launch="a"]')).toBeTruthy()
    expect(screen.queryByRole('feed')).toBeNull()
    expect(screen.getByPlaceholderText('What’s on your mind?')).toBeTruthy()
    expect(screen.getByRole('complementary')).toBeTruthy()
  })

  it('asks for your own satellites and launches, by your handle', async () => {
    serve({ '/launches': [], [SATELLITES]: [], [LAUNCHES]: [] })
    renderPage({ view: 'map' })
    await waitFor(() => expect(orbitApi.get).toHaveBeenCalledWith(SATELLITES))
    expect(orbitApi.get).toHaveBeenCalledWith(LAUNCHES)
  })

  it('switches view from the toggle', () => {
    serve({ '/launches': [] })
    const { onView } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Map' }))
    expect(onView).toHaveBeenLastCalledWith('map')
  })

  it('draws a lone planet and says so, when nobody orbits and nothing was launched', async () => {
    serve({ '/launches': [], [SATELLITES]: [], [LAUNCHES]: [] })
    const { container, onZoom } = renderPage({ view: 'map' })
    expect(await screen.findByText('No satellites yet. When someone orbits you, they’ll circle here.')).toBeTruthy()
    expect(screen.getByText('You haven’t launched anything in the last 7 days.')).toBeTruthy()
    expect(container.querySelector('[data-planet]')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(onZoom).toHaveBeenLastCalledWith('30d')
  })

  it('says so when nothing was ever launched', async () => {
    serve({ '/launches': [], [SATELLITES]: [], [LAUNCHES]: [] })
    renderPage({ view: 'map', zoom: 'all' })
    expect(await screen.findByText('You haven’t launched anything yet.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Zoom out' })).toBeNull()
  })

  it('says how many satellites and launches are left off the map', async () => {
    const satellites = Array.from({ length: 24 }, (_, i) => planet(`s${i}`))
    const launches = Array.from({ length: 50 }, (_, i) => launch(`l${i}`))
    serve({ '/launches': [], [SATELLITES]: satellites, [LAUNCHES]: launches })
    renderPage({ view: 'map' }, { satellites: 130 })
    expect(await screen.findByText('24 of 130 satellites')).toBeTruthy()
    expect(screen.getByText('Your 50 newest launches')).toBeTruthy()
  })

  it('says nothing about caps when everything fits', async () => {
    const launches = Array.from({ length: 49 }, (_, i) => launch(`l${i}`))
    serve({ '/launches': [], [SATELLITES]: [planet('ana')], [LAUNCHES]: launches })
    const { container } = renderPage({ view: 'map' }, { satellites: 1 })
    await waitFor(() => expect(container.querySelector('[data-satellite="ana"]')).toBeTruthy())
    expect(screen.queryByText(/of \d+ satellites/)).toBeNull()
    expect(screen.queryByText('Your 50 newest launches')).toBeNull()
  })

  it('says the map didn’t load, and tries again', async () => {
    serve({ '/launches': [], [LAUNCHES]: [] })
    const { container } = renderPage({ view: 'map' })
    expect(await screen.findByText('The map didn’t load')).toBeTruthy()
    serve({ '/launches': [], [SATELLITES]: [planet('ana')], [LAUNCHES]: [] })
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(container.querySelector('[data-satellite="ana"]')).toBeTruthy())
  })

  it('opens an active discussion in the panel from the map, and jumps to its card from the list', async () => {
    const hot = launch('hot', { content: 'Tides', resonances: 3, planetId: 'u9', planet: { handle: 'june', displayName: 'June' } })
    serve({ '/launches': [hot], [SATELLITES]: [], [LAUNCHES]: [] })
    const list = renderPage()
    const link = await screen.findByRole('link', { name: /Tides/ })
    expect(link.getAttribute('href')).toBe('#launch-hot')
    list.unmount()

    const map = renderPage({ view: 'map' })
    fireEvent.click(await screen.findByRole('link', { name: /Tides/ }))
    expect(map.onOpenLaunch).toHaveBeenLastCalledWith('hot')
  })
})
