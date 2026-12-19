import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'
import { type Planet, planetKeys } from '#services/planets.service'

import { PeopleToOrbit } from '../PeopleToOrbit'

vi.mock('#apis/orbit.api', () => ({ orbitApi: { get: vi.fn<(url: string, config?: unknown) => Promise<unknown>>() } }))
vi.mock('@tanstack/react-router', () => ({
  Link: ({ children, to, params, search }: { children: ReactNode; to: string; params?: Record<string, string>; search?: Record<string, string> }) => (
    <a href={Object.entries(params ?? {}).reduce((path, [key, value]) => path.replace('$' + key, value), to) + (search ? '?' + new URLSearchParams(search) : '')}>
      {children}
    </a>
  ),
}))

const planet = (handle: string, more: Partial<Planet> = {}): Planet => ({
  userId: handle,
  handle,
  displayName: handle[0]!.toUpperCase() + handle.slice(1),
  bio: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  satellites: 0,
  orbiting: 0,
  orbitedByMe: false,
  orbitsMe: false,
  ...more,
})

function renderRail(found: ReadonlyArray<Planet>) {
  vi.mocked(orbitApi.get).mockResolvedValue({ data: found })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  client.setQueryData(planetKeys.me(), planet('imani', { userId: 'imani' }))
  return render(
    <QueryClientProvider client={client}>
      <PeopleToOrbit />
    </QueryClientProvider>,
  )
}

beforeEach(() => vi.mocked(orbitApi.get).mockReset())

describe('PeopleToOrbit', () => {
  it('suggests planets you don’t orbit yet, each with a way to orbit them', async () => {
    renderRail([planet('ana'), planet('ben')])
    expect((await screen.findByRole('link', { name: 'Ana' })).getAttribute('href')).toBe('/planets/ana')
    expect(screen.getByRole('button', { name: /Orbit Ana/ })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ben' })).toBeTruthy()
  })

  it('leaves out you and anyone you already orbit', async () => {
    renderRail([planet('imani'), planet('ana', { orbitedByMe: true }), planet('ben')])
    await screen.findByRole('link', { name: 'Ben' })
    expect(screen.queryByRole('link', { name: 'Ana' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Imani' })).toBeNull()
  })

  it('shows five at most, and links to everyone', async () => {
    renderRail(['ana', 'ben', 'chloe', 'dev', 'eli', 'fatima', 'gus'].map((handle) => planet(handle)))
    await screen.findByRole('link', { name: 'Ana' })
    expect(screen.getAllByRole('listitem')).toHaveLength(5)
    expect(screen.getByRole('link', { name: 'See everyone' }).getAttribute('href')).toBe('/explore?tab=people')
  })

  it('marks who already orbits you', async () => {
    renderRail([planet('ana', { orbitsMe: true })])
    expect(await screen.findByText('Orbits you')).toBeTruthy()
  })

  it('says so when there is nobody new to suggest', async () => {
    renderRail([planet('ana', { orbitedByMe: true })])
    expect(await screen.findByText('You orbit everyone here so far.')).toBeTruthy()
  })
})
