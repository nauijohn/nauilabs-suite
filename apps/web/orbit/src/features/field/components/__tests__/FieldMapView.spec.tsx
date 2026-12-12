import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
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
const scene = vi.hoisted(() => ({ broken: false }))
vi.mock('../FieldMap3D', () => ({
  default: () => {
    if (scene.broken) throw new Error('WebGL context lost')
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

function renderView() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <FieldMapView planet={me} zoom="7d" onZoom={() => {}} onOpenLaunch={() => {}} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  scene.broken = false
  vi.mocked(orbitApi.get).mockReset()
  vi.mocked(orbitApi.get).mockResolvedValue({ data: [] })
})

describe('FieldMapView: 3D or flat', () => {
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
})
