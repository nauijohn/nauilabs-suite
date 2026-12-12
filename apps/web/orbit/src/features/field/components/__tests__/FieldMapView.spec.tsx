import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import type { ComponentProps, ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'
import type { Planet } from '#services/planets.service'

import { supportsWebGL } from '../../lib/webgl'
import { FieldMapView } from '../FieldMapView'

vi.mock('#apis/orbit.api', () => ({ orbitApi: { get: vi.fn<(url: string) => Promise<unknown>>() } }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/planets">{children}</a>,
}))
vi.mock('../../lib/webgl', () => ({ supportsWebGL: vi.fn<() => boolean>() }))
// Stands in for the real scene, which needs a graphics card. `broken` makes it fail the way a lost context does.
const scene = vi.hoisted(() => ({ broken: false, lost: false }))
vi.mock('../FieldMap3D', () => ({
  default: ({ onFail }: { onFail: () => void }) => {
    if (scene.broken) throw new Error('could not start')
    // A lost graphics context throws nothing: the scene has to say so itself.
    if (scene.lost) queueMicrotask(onFail)
    return <div data-testid="map-3d" />
  },
}))

const me: Planet = {
  userId: 'u1',
  handle: 'imani',
  displayName: 'Imani',
  bio: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  satellites: 0,
  orbiting: 0,
  orbitedByMe: false,
  orbitsMe: false,
}

function renderView(props: Partial<ComponentProps<typeof FieldMapView>> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <FieldMapView planet={me} mine onOpenLaunch={() => {}} {...props} />
    </QueryClientProvider>,
  )
}

const DAY = 86_400_000
const launched = (id: string, daysAgo: number) => ({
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
  createdAt: new Date(Date.now() - daysAgo * DAY).toISOString(),
})
/** The server's answers for one planet: no satellites, these launches. */
function serveLaunches(launches: ReadonlyArray<unknown>) {
  vi.mocked(orbitApi.get).mockImplementation((url: string) => Promise.resolve({ data: url.endsWith('/launches') ? launches : [] }))
}
const shown = (container: HTMLElement) => [...container.querySelectorAll('[data-launch]')].map((el) => el.getAttribute('data-launch'))

beforeEach(() => {
  scene.broken = false
  scene.lost = false
  vi.mocked(orbitApi.get).mockReset()
  vi.mocked(orbitApi.get).mockResolvedValue({ data: [] })
})

describe('FieldMapView: 3D or flat', () => {
  // First on purpose: once the 3D code has been fetched it stays fetched, and nothing waits again.
  it('says the map is loading while the 3D code is fetched', async () => {
    vi.mocked(supportsWebGL).mockReturnValue(true)
    renderView()
    expect(screen.getByText('Loading the map…')).toBeTruthy()
    expect(await screen.findByTestId('map-3d')).toBeTruthy()
  })

  it('shows the 3D map where the browser can draw it', async () => {
    vi.mocked(supportsWebGL).mockReturnValue(true)
    const { container } = renderView()
    expect(await screen.findByTestId('map-3d')).toBeTruthy()
    expect(container.querySelector('[data-map]')).toBeNull()
  })

  it('shows the flat map where there is no WebGL, without fetching the 3D one', async () => {
    vi.mocked(supportsWebGL).mockReturnValue(false)
    const { container } = renderView()
    await waitFor(() => expect(container.querySelector('[data-map]')).toBeTruthy())
    expect(screen.queryByTestId('map-3d')).toBeNull()
  })

  it('falls back to the flat map if the 3D one fails', async () => {
    vi.mocked(supportsWebGL).mockReturnValue(true)
    scene.broken = true
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { container } = renderView()
    await waitFor(() => expect(container.querySelector('[data-map]')).toBeTruthy())
    expect(screen.queryByTestId('map-3d')).toBeNull()
    quiet.mockRestore()
  })

  it('falls back to the flat map when the 3D one reports that it lost its graphics context', async () => {
    vi.mocked(supportsWebGL).mockReturnValue(true)
    scene.lost = true
    const { container } = renderView()
    await waitFor(() => expect(container.querySelector('[data-map]')).toBeTruthy())
    expect(screen.queryByTestId('map-3d')).toBeNull()
  })
})

describe('FieldMapView: scrolling through time', () => {
  beforeEach(() => {
    vi.mocked(supportsWebGL).mockReturnValue(false)
    serveLaunches([launched('recent', 2), launched('older', 20)])
  })

  it('opens on the last week', async () => {
    const { container } = renderView()
    await waitFor(() => expect(shown(container)).toEqual(['recent']))
    expect(screen.getByText('Last 7 days')).toBeTruthy()
  })

  it('reaches further back as the wheel turns down over the map, and comes back as it turns up', async () => {
    const { container } = renderView()
    await waitFor(() => expect(shown(container)).toEqual(['recent']))
    const map = container.querySelector('[data-map-frame]')!
    fireEvent.wheel(map, { deltaY: 1800 })
    await waitFor(() => expect(shown(container)).toEqual(['recent', 'older']))
    expect(screen.queryByText('Last 7 days')).toBeNull()
    fireEvent.wheel(map, { deltaY: -1800 })
    await waitFor(() => expect(shown(container)).toEqual(['recent']))
  })

  it('keeps the page from scrolling while the map has further to go, and lets it scroll at either end', async () => {
    const { container } = renderView()
    await waitFor(() => expect(shown(container)).toEqual(['recent']))
    const map = container.querySelector('[data-map-frame]')!
    // fireEvent returns false when the event's default was prevented.
    expect(fireEvent.wheel(map, { deltaY: 100 })).toBe(false)
    fireEvent.wheel(map, { deltaY: 100_000 })
    await waitFor(() => expect(screen.getByText('Everything')).toBeTruthy())
    expect(fireEvent.wheel(map, { deltaY: 100 })).toBe(true)
    fireEvent.wheel(map, { deltaY: -100_000 })
    await waitFor(() => expect(screen.getByText('Last day')).toBeTruthy())
    expect(fireEvent.wheel(map, { deltaY: -100 })).toBe(true)
  })

  it('still answers the wheel after the map failed to load and was tried again', async () => {
    // A 404 is not retried, so the failure shows at once.
    const response = { status: 404, data: {}, headers: {}, statusText: '', config: { headers: new AxiosHeaders() } } as AxiosResponse
    vi.mocked(orbitApi.get).mockRejectedValue(new AxiosError('failed', undefined, undefined, undefined, response))
    const { container } = renderView()
    expect(await screen.findByText('The map didn’t load')).toBeTruthy()
    serveLaunches([launched('recent', 2), launched('older', 20)])
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await waitFor(() => expect(shown(container)).toEqual(['recent']))
    fireEvent.wheel(container.querySelector('[data-map-frame]')!, { deltaY: 1800 })
    await waitFor(() => expect(shown(container)).toEqual(['recent', 'older']))
  })

  it('leaves a pinch (ctrl + wheel) and a sideways swipe to the browser', async () => {
    const { container } = renderView()
    await waitFor(() => expect(shown(container)).toEqual(['recent']))
    const map = container.querySelector('[data-map-frame]')!
    expect(fireEvent.wheel(map, { deltaY: 300, ctrlKey: true })).toBe(true)
    expect(fireEvent.wheel(map, { deltaY: 20, deltaX: 300 })).toBe(true)
    expect(screen.getByText('Last 7 days')).toBeTruthy()
  })

  it('has a slider for the same thing, named for what it changes', async () => {
    renderView()
    await screen.findByText('Last 7 days')
    // jsdom counts the slider's visually hidden input as hidden; a browser does not.
    const slider = screen.getByRole('slider', { hidden: true })
    expect(document.getElementById(slider.getAttribute('aria-labelledby')!)?.textContent).toBe('How far back: Last 7 days')
    fireEvent.change(slider, { target: { value: '1000' } })
    await waitFor(() => expect(screen.getByText('Everything')).toBeTruthy())
  })

  it('says so when nothing was launched in the span, and offers the way back', async () => {
    serveLaunches([launched('older', 20)])
    renderView()
    expect(await screen.findByText('You haven’t launched anything in the last 7 days.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Show everything' }))
    await waitFor(() => expect(screen.getByText('Everything')).toBeTruthy())
    expect(screen.queryByRole('button', { name: 'Show everything' })).toBeNull()
  })
})

describe('FieldMapView: someone else’s planet', () => {
  beforeEach(() => {
    vi.mocked(supportsWebGL).mockReturnValue(false)
    serveLaunches([])
  })

  it('speaks about them by name, not as you', async () => {
    renderView({ planet: { ...me, userId: 'u2', handle: 'ana', displayName: 'Ana Reyes' }, mine: false })
    expect(await screen.findByText('Ana Reyes hasn’t launched anything in the last 7 days.')).toBeTruthy()
    expect(screen.getByText('No satellites yet. When someone orbits Ana Reyes, they’ll circle here.')).toBeTruthy()
  })
})
