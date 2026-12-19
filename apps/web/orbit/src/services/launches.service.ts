import { problemType } from '@nauilabs/contracts/platform/problems'
import { type FeedSort, FieldWindow, NewLaunch } from '@nauilabs/contracts/orbit/launches/requests'
import { Launch as LaunchSchema } from '@nauilabs/contracts/orbit/launches/responses'
import { type QueryClient, mutationOptions, queryOptions } from '@tanstack/react-query'
import { Schema } from 'effect'

import { orbitApi } from '#apis/orbit.api'
import { problemTypeOf } from '#lib/api-error'

/**
 * Launches and their echoes: the Field, threads, launching, echoing,
 * resonating, deleting
 * (`/api/orbit/v1/launches`, the `Launch` contract).
 */

export type Launch = typeof LaunchSchema.Type
export type { FeedSort, FieldWindow }

const decodeLaunch = Schema.decodeUnknownSync(LaunchSchema)
const decodeField = Schema.decodeUnknownSync(Schema.Array(LaunchSchema))
const encodeNewLaunch = Schema.encodeSync(NewLaunch)

export const launchKeys = {
  all: ['orbit-launches'] as const,
  /** One cache entry per window and order. */
  field: (window: FieldWindow, sort?: FeedSort) => [...launchKeys.all, 'field', window, sort ?? 'oldest'] as const,
  /** One launch (or echo), for its page and the side panel. */
  launch: (id: string) => [...launchKeys.all, 'launch', id] as const,
  /** A launch's echoes, oldest first. */
  echoes: (id: string) => [...launchKeys.all, 'echoes', id] as const,
  /** What one planet has launched, newest first, for its profile. Keyed by lowercase handle. */
  planet: (handle: string) => [...launchKeys.all, 'planet', handle.toLowerCase()] as const,
}

const launchPath = (id: string) => `/launches/${encodeURIComponent(id)}`

/** True for the caches that hold a list of launches: Field windows, threads and profiles. */
const isList = (queryKey: readonly unknown[]) =>
  queryKey[1] === 'field' || queryKey[1] === 'echoes' || queryKey[1] === 'planet'

/** How many echoes the server previews under each launch (`topEchoes`). */
const PREVIEW_MAX = 2
/** How many planets who echoed a launch the server names (`echoers`). */
const ECHOERS_MAX = 3

/**
 * You just echoed `launch`: you're now the latest to join in. You're only
 * counted as new when every echoer was already shown, since only then can we
 * tell you weren't among them.
 */
function joinEchoers(launch: Launch, you: Launch['planet']): Launch {
  const known = launch.echoers.some((p) => p.handle === you.handle)
  const everyoneShown = launch.echoerCount <= launch.echoers.length
  return {
    ...launch,
    echoers: [you, ...launch.echoers.filter((p) => p.handle !== you.handle)].slice(0, ECHOERS_MAX),
    echoerCount: !known && everyoneShown ? launch.echoerCount + 1 : launch.echoerCount,
  }
}

/**
 * Applies `change` to every cached copy of every launch: each Field window,
 * each thread, each single launch, and the echoes previewed under them. Zoom
 * levels, the panel and the page then never disagree. Caches that were never
 * loaded stay unloaded.
 */
function updateEverywhere(client: QueryClient, change: (launch: Launch) => Launch) {
  const deep = (launch: Launch): Launch => {
    const next = change(launch)
    return next.topEchoes.length === 0 ? next : { ...next, topEchoes: next.topEchoes.map(change) }
  }
  client.setQueriesData<ReadonlyArray<Launch>>({ queryKey: launchKeys.all, predicate: (q) => isList(q.queryKey) }, (list) =>
    list?.map(deep),
  )
  client.setQueriesData<Launch>({ queryKey: [...launchKeys.all, 'launch'] }, (one) => (one ? deep(one) : one))
}

/** Removes a launch (or echo) from every cached list and every preview. */
function removeEverywhere(client: QueryClient, id: string) {
  client.setQueriesData<ReadonlyArray<Launch>>({ queryKey: launchKeys.all, predicate: (q) => isList(q.queryKey) }, (list) =>
    list?.filter((launch) => launch.id !== id),
  )
  updateEverywhere(client, (launch) =>
    launch.topEchoes.some((echo) => echo.id === id)
      ? { ...launch, topEchoes: launch.topEchoes.filter((echo) => echo.id !== id) }
      : launch,
  )
  client.removeQueries({ queryKey: launchKeys.launch(id), exact: true })
}

/**
 * Swaps an updated launch into every cache. A launch's preview keeps the
 * echoes and order already on screen (with the server's fresh counts): the
 * server re-ranks on every answer, and the preview only re-ranks when the
 * Field next loads.
 */
const swapIn = (client: QueryClient, updated: Launch) =>
  updateEverywhere(client, (launch) =>
    launch.id === updated.id
      ? {
          ...updated,
          topEchoes: launch.topEchoes.map((shown) => updated.topEchoes.find((fresh) => fresh.id === shown.id) ?? shown),
        }
      : launch,
  )

const countEchoes = (client: QueryClient, launchId: string, by: number) =>
  updateEverywhere(client, (launch) => (launch.id === launchId ? { ...launch, echoes: Math.max(0, launch.echoes + by) } : launch))

/** `GET /launches?window=&sort=`: everyone's launches in a window: `trending`, `latest`, or (left out) oldest first. */
export function getField(window: FieldWindow = '7d', sort?: FeedSort) {
  return queryOptions({
    queryKey: launchKeys.field(window, sort),
    queryFn: async (): Promise<ReadonlyArray<Launch>> => {
      const { data } = await orbitApi.get<unknown>('/launches', { params: sort ? { window, sort } : { window } })
      return decodeField(data)
    },
  })
}

/** `GET /planets/handle/:handle/launches`: what a planet has launched, newest first. */
export function getPlanetLaunches(handle: string) {
  return queryOptions({
    queryKey: launchKeys.planet(handle),
    queryFn: async (): Promise<ReadonlyArray<Launch>> => {
      const { data } = await orbitApi.get<unknown>(`/planets/handle/${encodeURIComponent(handle)}/launches`)
      return decodeField(data)
    },
    retry: retryUnlessGone,
  })
}

/** `POST /launches`: the signed-in user is the author. Refetches the Field so the server's ranking holds. */
export function createLaunch() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'create'],
    mutationFn: async (content: string) => {
      const { data } = await orbitApi.post<unknown>('/launches', encodeNewLaunch({ content: content.trim() }))
      return decodeLaunch(data)
    },
    onSuccess: (_launch, _input, _result, { client }) =>
      Promise.all([
        client.invalidateQueries({ queryKey: [...launchKeys.all, 'field'] }),
        client.invalidateQueries({ queryKey: [...launchKeys.all, 'planet'] }),
      ]),
  })
}

/** `POST /launches/:id/resonance`: resonate. Swaps the updated launch into every cached window. */
export function resonate() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'resonate'],
    mutationFn: async (id: string) => decodeLaunch((await orbitApi.post<unknown>(`${launchPath(id)}/resonance`)).data),
    onSuccess: (updated, _id, _result, { client }) => swapIn(client, updated),
  })
}

/** `DELETE /launches/:id/resonance`: take a resonance back. */
export function unresonate() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'unresonate'],
    mutationFn: async (id: string) => decodeLaunch((await orbitApi.delete<unknown>(`${launchPath(id)}/resonance`)).data),
    onSuccess: (updated, _id, _result, { client }) => swapIn(client, updated),
  })
}

/**
 * `DELETE /launches/:id`: a planet removes its own launch or echo. It leaves
 * every cached list; an echo also takes one off its launch's count.
 */
export function deleteLaunch() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'delete'],
    mutationFn: async (target: Pick<Launch, 'id' | 'parentId'>) => {
      await orbitApi.delete(launchPath(target.id))
      return target
    },
    onSuccess: (target, _input, _result, { client }) => {
      removeEverywhere(client, target.id)
      if (target.parentId) {
        countEchoes(client, target.parentId, -1)
        // The preview has a gap now; the server knows which echo fills it.
        void client.invalidateQueries({ queryKey: [...launchKeys.all, 'field'] })
      }
    },
  })
}

/**
 * A thread whose launch was deleted answers 404 every time: say so at once
 * rather than after three retries. Other failures still get the usual retries.
 */
const retryUnlessGone = (failureCount: number, error: Error) =>
  problemTypeOf(error) !== problemType('launch-not-found') && failureCount < 3

/** `GET /launches/:id`: one launch, for its page and the side panel. */
export function getLaunch(id: string) {
  return queryOptions({
    queryKey: launchKeys.launch(id),
    retry: retryUnlessGone,
    queryFn: async (): Promise<Launch> => decodeLaunch((await orbitApi.get<unknown>(launchPath(id))).data),
  })
}

/** `GET /launches/:id/echoes`: the thread, oldest first. */
export function getEchoes(id: string) {
  return queryOptions({
    queryKey: launchKeys.echoes(id),
    retry: retryUnlessGone,
    queryFn: async (): Promise<ReadonlyArray<Launch>> =>
      decodeField((await orbitApi.get<unknown>(`${launchPath(id)}/echoes`)).data),
  })
}

/**
 * `POST /launches/:id/echoes`: echo back. The echo joins the end of its thread
 * (if loaded) and the launch's echo count goes up everywhere it's cached.
 */
export function createEcho() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'echo'],
    mutationFn: async ({ launchId, content }: { launchId: string; content: string }) => {
      const { data } = await orbitApi.post<unknown>(`${launchPath(launchId)}/echoes`, encodeNewLaunch({ content: content.trim() }))
      return decodeLaunch(data)
    },
    onSuccess: (echo, { launchId }, _result, { client }) => {
      client.setQueriesData<ReadonlyArray<Launch>>({ queryKey: launchKeys.echoes(launchId), exact: true }, (thread) =>
        thread ? [...thread, echo] : thread,
      )
      countEchoes(client, launchId, 1)
      // Your echo shows under the launch in the Field while its preview has room.
      updateEverywhere(client, (launch) => {
        if (launch.id !== launchId) return launch
        const joined = joinEchoers(launch, echo.planet)
        return joined.topEchoes.length < PREVIEW_MAX ? { ...joined, topEchoes: [...joined.topEchoes, echo] } : joined
      })
    },
  })
}
