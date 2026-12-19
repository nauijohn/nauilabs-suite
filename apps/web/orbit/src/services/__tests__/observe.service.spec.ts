import { QueryClient, type MutationOptions } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'

import { getPlanetLaunches, type Launch, launchKeys, resonate } from '../launches.service'
import { leaveOrbit, orbitPlanet, type Planet, planetKeys, searchPlanets } from '../planets.service'

vi.mock('#apis/orbit.api', () => ({
  orbitApi: {
    get: vi.fn<() => Promise<unknown>>(),
    post: vi.fn<() => Promise<unknown>>(),
    delete: vi.fn<() => Promise<unknown>>(),
  },
}))

const planet = (handle: string, extra: Partial<Planet> = {}): Planet => ({
  userId: `u-${handle}`,
  handle,
  displayName: handle,
  bio: null,
  createdAt: '2026-12-12T00:00:00.000Z',
  satellites: 0,
  orbiting: 0,
  orbitedByMe: false,
  orbitsMe: false,
  ...extra,
})

function run<TData, TVariables>(client: QueryClient, options: MutationOptions<TData, Error, TVariables>, variables: TVariables) {
  return client.getMutationCache().build(client, options).execute(variables)
}

describe('searchPlanets', () => {
  it('sends what was typed, trimmed, and nothing at all for an empty box', async () => {
    vi.mocked(orbitApi.get).mockResolvedValue({ data: [planet('june')] })
    const client = new QueryClient()
    await client.fetchQuery(searchPlanets('  jun '))
    expect(orbitApi.get).toHaveBeenLastCalledWith('/planets', { params: { q: 'jun' } })
    await client.fetchQuery(searchPlanets('   '))
    expect(orbitApi.get).toHaveBeenLastCalledWith('/planets', { params: {} })
    expect(searchPlanets(' jun ').queryKey).toEqual(searchPlanets('jun').queryKey)
  })
})

describe('orbiting from Observe or a profile', () => {
  it('swaps the updated planet into search results and its profile, and refreshes your counts', async () => {
    const client = new QueryClient()
    client.setQueryData(planetKeys.search('ju'), [planet('june'), planet('julia')])
    client.setQueryData(planetKeys.byHandle('june'), planet('june'))
    client.setQueryData(planetKeys.me(), planet('imani'))
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: planet('june', { satellites: 1, orbitedByMe: true }) })

    await run(client, orbitPlanet(), 'june')

    expect(orbitApi.post).toHaveBeenCalledWith('/planets/handle/june/orbit')
    expect(client.getQueryData<Planet[]>(planetKeys.search('ju'))?.map((p) => [p.handle, p.orbitedByMe])).toEqual([
      ['june', true],
      ['julia', false],
    ])
    expect(client.getQueryData<Planet>(planetKeys.byHandle('june'))).toMatchObject({ satellites: 1, orbitedByMe: true })
    expect(client.getQueryState(planetKeys.me())?.isInvalidated).toBe(true)
  })

  it('leaving an orbit does the same in reverse', async () => {
    const client = new QueryClient()
    client.setQueryData(planetKeys.byHandle('june'), planet('june', { satellites: 1, orbitedByMe: true }))
    vi.mocked(orbitApi.delete).mockResolvedValueOnce({ data: planet('june') })

    await run(client, leaveOrbit(), 'june')

    expect(orbitApi.delete).toHaveBeenCalledWith('/planets/handle/june/orbit')
    expect(client.getQueryData<Planet>(planetKeys.byHandle('june'))).toMatchObject({ satellites: 0, orbitedByMe: false })
  })
})

describe("a planet's launches on its profile", () => {
  it('stay in step when a launch there is resonated', async () => {
    const launch = {
      id: 'L1',
      planetId: 'u-june',
      parentId: null,
      content: 'hi',
      resonances: 0,
      resonatedByMe: false,
      echoes: 0,
      topEchoes: [],
      echoers: [],
      echoerCount: 0,
      planet: { handle: 'june', displayName: 'june' },
      createdAt: '2026-12-12T00:00:00.000Z',
    } satisfies Launch
    const client = new QueryClient()
    client.setQueryData(getPlanetLaunches('june').queryKey, [launch])
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: { ...launch, resonances: 1, resonatedByMe: true } })

    await run(client, resonate(), 'L1')

    expect(client.getQueryData<Launch[]>(launchKeys.planet('june'))?.[0]).toMatchObject({ resonances: 1 })
  })
})
