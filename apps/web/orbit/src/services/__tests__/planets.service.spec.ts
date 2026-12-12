import { problemType } from '@nauilabs/contracts/platform/problems'
import { QueryClient } from '@tanstack/react-query'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'

import { getMyPlanet } from '../planets.service'

vi.mock('#apis/orbit.api', () => ({ orbitApi: { get: vi.fn<() => Promise<unknown>>() } }))

function failure(status: number, type?: string) {
  const response = { status, data: type ? { type } : {}, headers: {}, statusText: '', config: { headers: new AxiosHeaders() } } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

describe('getMyPlanet', () => {
  it('resolves null on planet-not-found, meaning "set up your planet"', async () => {
    vi.mocked(orbitApi.get).mockRejectedValue(failure(404, problemType('planet-not-found')))
    await expect(new QueryClient().fetchQuery(getMyPlanet())).resolves.toBeNull()
  })

  it('throws on other errors', async () => {
    vi.mocked(orbitApi.get).mockRejectedValue(failure(500))
    await expect(new QueryClient().fetchQuery(getMyPlanet())).rejects.toBeInstanceOf(AxiosError)
  })

  it('decodes the planet', async () => {
    const planet = { userId: 'u1', handle: 'imani', displayName: 'Imani', bio: null, createdAt: '2026-01-01T00:00:00.000Z', satellites: 0, orbiting: 0, orbitedByMe: false, orbitsMe: false }
    vi.mocked(orbitApi.get).mockResolvedValue({ data: planet })
    await expect(new QueryClient().fetchQuery(getMyPlanet())).resolves.toEqual(planet)
  })
})
