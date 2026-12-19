import { problemType } from '@nauilabs/contracts/platform/problems'
import { QueryClient, type MutationOptions } from '@tanstack/react-query'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import { orbitApi } from '#apis/orbit.api'

import { createEcho, deleteLaunch, getEchoes, getLaunch, type Launch, launchKeys, resonate } from '../launches.service'

vi.mock('#apis/orbit.api', () => ({
  orbitApi: {
    get: vi.fn<() => Promise<unknown>>(),
    post: vi.fn<() => Promise<unknown>>(),
    delete: vi.fn<() => Promise<unknown>>(),
  },
}))

const at = '2026-12-12T00:00:00.000Z'
const launch = (id: string, extra: Partial<Launch> = {}): Launch => ({
  id,
  planetId: 'u1',
  parentId: null,
  content: id,
  resonances: 0,
  resonatedByMe: false,
  echoes: 0,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: 'imani', displayName: 'Imani' },
  createdAt: at,
  ...extra,
})

/** Runs a mutation's options against a client, the way useMutation would. */
function run<TData, TVariables>(client: QueryClient, options: MutationOptions<TData, Error, TVariables>, variables: TVariables) {
  return client.getMutationCache().build(client, options).execute(variables)
}

describe('createEcho', () => {
  it('adds the echo to its thread and one to the launch everywhere it is cached', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.field('7d'), [launch('L1', { echoes: 1 }), launch('L2')])
    client.setQueryData(launchKeys.field('all'), [launch('L1', { echoes: 1 })])
    client.setQueryData(launchKeys.launch('L1'), launch('L1', { echoes: 1 }))
    client.setQueryData(launchKeys.echoes('L1'), [launch('E1', { parentId: 'L1' })])
    const echo = launch('E2', { parentId: 'L1', content: 'gorgeous' })
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: echo })

    await run(client, createEcho(), { launchId: 'L1', content: '  gorgeous ' })

    expect(orbitApi.post).toHaveBeenCalledWith('/launches/L1/echoes', { content: 'gorgeous' })
    expect(client.getQueryData<Launch[]>(launchKeys.echoes('L1'))?.map((e) => e.id)).toEqual(['E1', 'E2'])
    expect(client.getQueryData<Launch[]>(launchKeys.field('7d'))?.map((l) => l.echoes)).toEqual([2, 0])
    expect(client.getQueryData<Launch[]>(launchKeys.field('all'))?.[0]?.echoes).toBe(2)
    expect(client.getQueryData<Launch>(launchKeys.launch('L1'))?.echoes).toBe(2)
  })

  it("doesn't invent a thread that was never loaded", async () => {
    const client = new QueryClient()
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: launch('E1', { parentId: 'L1' }) })
    await run(client, createEcho(), { launchId: 'L1', content: 'hi' })
    expect(client.getQueryData(launchKeys.echoes('L1'))).toBeUndefined()
    expect(client.getQueryData(launchKeys.launch('L1'))).toBeUndefined()
  })
})

describe('deleteLaunch', () => {
  it('removes an echo from its thread and takes one off its launch', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.field('7d'), [launch('L1', { echoes: 2 })])
    client.setQueryData(launchKeys.launch('L1'), launch('L1', { echoes: 2 }))
    client.setQueryData(launchKeys.echoes('L1'), [launch('E1', { parentId: 'L1' }), launch('E2', { parentId: 'L1' })])
    vi.mocked(orbitApi.delete).mockResolvedValueOnce({})

    await run(client, deleteLaunch(), { id: 'E1', parentId: 'L1' })

    expect(client.getQueryData<Launch[]>(launchKeys.echoes('L1'))?.map((e) => e.id)).toEqual(['E2'])
    expect(client.getQueryData<Launch[]>(launchKeys.field('7d'))?.[0]?.echoes).toBe(1)
    expect(client.getQueryData<Launch>(launchKeys.launch('L1'))?.echoes).toBe(1)
  })

  it('removes a launch from every Field window', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.field('7d'), [launch('L1'), launch('L2')])
    client.setQueryData(launchKeys.field('30d'), [launch('L1')])
    vi.mocked(orbitApi.delete).mockResolvedValueOnce({})

    await run(client, deleteLaunch(), { id: 'L1', parentId: null })

    expect(client.getQueryData<Launch[]>(launchKeys.field('7d'))?.map((l) => l.id)).toEqual(['L2'])
    expect(client.getQueryData<Launch[]>(launchKeys.field('30d'))).toEqual([])
  })
})

describe('resonate', () => {
  it('swaps a resonated echo into its thread', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.echoes('L1'), [launch('E1', { parentId: 'L1' })])
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: launch('E1', { parentId: 'L1', resonances: 1, resonatedByMe: true }) })

    await run(client, resonate(), 'E1')

    expect(client.getQueryData<Launch[]>(launchKeys.echoes('L1'))?.[0]).toMatchObject({ resonances: 1, resonatedByMe: true })
  })

  it('swaps a resonated launch into its own page cache', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.launch('L1'), launch('L1'))
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: launch('L1', { resonances: 1, resonatedByMe: true }) })

    await run(client, resonate(), 'L1')

    expect(client.getQueryData<Launch>(launchKeys.launch('L1'))).toMatchObject({ resonances: 1, resonatedByMe: true })
  })
})

function failure(status: number, type?: string) {
  const response = { status, data: type ? { type } : {}, headers: {}, statusText: '', config: { headers: new AxiosHeaders() } } as AxiosResponse
  return new AxiosError('failed', undefined, undefined, undefined, response)
}

describe('threads of a deleted launch', () => {
  it.each([
    ['getLaunch', getLaunch('L1')],
    ['getEchoes', getEchoes('L1')],
  ])('%s says "gone" at once instead of retrying a 404, but still retries a blip', (_name, options) => {
    const retry = options.retry as (failureCount: number, error: Error) => boolean
    expect(retry(0, failure(404, problemType('launch-not-found')))).toBe(false)
    expect(retry(0, failure(503))).toBe(true)
    expect(retry(3, failure(503))).toBe(false)
  })
})

describe('the preview under each launch in the Field', () => {
  const card = (top: Launch[], echoes = top.length) => launch('L1', { echoes, topEchoes: top })
  const e = (id: string, extra: Partial<Launch> = {}) => launch(id, { parentId: 'L1', ...extra })

  it('resonating a previewed echo updates it on its card, without moving it', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.field('7d'), [card([e('E1'), e('E2')])])
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: e('E2', { resonances: 5, resonatedByMe: true }) })

    await run(client, resonate(), 'E2')

    const top = client.getQueryData<Launch[]>(launchKeys.field('7d'))?.[0]?.topEchoes
    expect(top?.map((x) => [x.id, x.resonances])).toEqual([['E1', 0], ['E2', 5]])
  })

  it('a new echo joins the preview while there is room', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.field('7d'), [card([e('E1')])])
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: e('E2') })

    await run(client, createEcho(), { launchId: 'L1', content: 'hi' })

    const shown = client.getQueryData<Launch[]>(launchKeys.field('7d'))?.[0]
    expect(shown?.topEchoes.map((x) => x.id)).toEqual(['E1', 'E2'])
    expect(shown?.echoes).toBe(2)
  })

  it('a full preview stays as it is; only the count goes up', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.field('7d'), [card([e('E1'), e('E2')])])
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: e('E3') })

    await run(client, createEcho(), { launchId: 'L1', content: 'hi' })

    const shown = client.getQueryData<Launch[]>(launchKeys.field('7d'))?.[0]
    expect(shown?.topEchoes.map((x) => x.id)).toEqual(['E1', 'E2'])
    expect(shown?.echoes).toBe(3)
  })

  it('a deleted echo leaves the preview, and the Field refetches to refill it', async () => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.field('7d'), [card([e('E1'), e('E2')], 3)])
    vi.mocked(orbitApi.delete).mockResolvedValueOnce({})

    await run(client, deleteLaunch(), { id: 'E1', parentId: 'L1' })

    const shown = client.getQueryData<Launch[]>(launchKeys.field('7d'))?.[0]
    expect(shown?.topEchoes.map((x) => x.id)).toEqual(['E2'])
    expect(shown?.echoes).toBe(2)
    expect(client.getQueryState(launchKeys.field('7d'))?.isInvalidated).toBe(true)
  })
})

describe('resonating a launch while its preview is showing', () => {
  it('keeps the preview as shown, with fresh counts, even if the server now ranks it differently', async () => {
    const client = new QueryClient()
    const e = (id: string, resonances = 1) => launch(id, { parentId: 'L1', resonances })
    client.setQueryData(launchKeys.field('7d'), [launch('L1', { echoes: 3, topEchoes: [e('A'), e('C')] })])
    vi.mocked(orbitApi.post).mockResolvedValueOnce({
      data: launch('L1', { echoes: 3, resonances: 1, resonatedByMe: true, topEchoes: [e('B', 4), e('A', 2)] }),
    })

    await run(client, resonate(), 'L1')

    const shown = client.getQueryData<Launch[]>(launchKeys.field('7d'))?.[0]
    expect(shown).toMatchObject({ resonances: 1, resonatedByMe: true })
    expect(shown?.topEchoes.map((x) => [x.id, x.resonances])).toEqual([['A', 2], ['C', 1]])
  })
})

describe('who joined in, after you echo', () => {
  const p = (handle: string) => ({ handle, displayName: handle })
  const mine = launch('E9', { parentId: 'L1', planet: { handle: 'imani', displayName: 'Imani' } })
  const echoAs = async (start: Partial<Launch>) => {
    const client = new QueryClient()
    client.setQueryData(launchKeys.field('7d'), [launch('L1', { topEchoes: [launch('E1')], ...start })])
    vi.mocked(orbitApi.post).mockResolvedValueOnce({ data: mine })
    await run(client, createEcho(), { launchId: 'L1', content: 'hi' })
    return client.getQueryData<Launch[]>(launchKeys.field('7d'))?.[0]
  }

  it('puts you first and counts you, when everyone who echoed was already shown', async () => {
    const shown = await echoAs({ echoers: [p('june'), p('theo')], echoerCount: 2 })
    expect(shown?.echoers.map((x) => x.handle)).toEqual(['imani', 'june', 'theo'])
    expect(shown?.echoerCount).toBe(3)
  })

  it('moves you to the front without counting you twice', async () => {
    const shown = await echoAs({ echoers: [p('june'), p('imani')], echoerCount: 2 })
    expect(shown?.echoers.map((x) => x.handle)).toEqual(['imani', 'june'])
    expect(shown?.echoerCount).toBe(2)
  })

  it('keeps three faces, and leaves the total alone when it may already include you', async () => {
    const shown = await echoAs({ echoers: [p('june'), p('theo'), p('mara')], echoerCount: 5 })
    expect(shown?.echoers.map((x) => x.handle)).toEqual(['imani', 'june', 'theo'])
    expect(shown?.echoerCount).toBe(5)
  })
})
