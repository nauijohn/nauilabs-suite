import { problemType } from '@nauilabs/contracts/platform/problems'
import { QueryClient } from '@tanstack/react-query'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'

import { getMyPlanet, getSatellites, planetKeys } from '../planets.service'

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

describe('getSatellites', () => {
  const ana = { userId: 'u2', handle: 'ana', displayName: 'Ana', bio: null, createdAt: '2026-01-01T00:00:00.000Z', satellites: 1, orbiting: 2, orbitedByMe: false, orbitsMe: true }

  it("asks for that planet's satellites and decodes them", async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [ana] })
    await expect(new QueryClient().fetchQuery(getSatellites('Imani'))).resolves.toEqual([ana])
    expect(orbitApi.get).toHaveBeenLastCalledWith('/planets/handle/Imani/satellites')
  })

  it('is keyed by lowercase handle', () => {
    expect(getSatellites('Imani').queryKey).toEqual(['orbit-planets', 'satellites', 'imani'])
    expect(planetKeys.satellites('IMANI')).toEqual(['orbit-planets', 'satellites', 'imani'])
  })

  it('rejects an answer that is not a list of planets', async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [{ handle: 'ana' }] })
    await expect(new QueryClient().fetchQuery({ ...getSatellites('imani'), retry: false })).rejects.toThrow(/userId/)
  })
})
