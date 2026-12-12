import { FieldWindow, NewLaunch } from '@nauilabs/contracts/orbit/launches/requests'
import { Launch as LaunchSchema } from '@nauilabs/contracts/orbit/launches/responses'
import { type QueryClient, mutationOptions, queryOptions } from '@tanstack/react-query'
import { Schema } from 'effect'

import { orbitApi } from '#apis/orbit.api'

/**
 * Launches: the Field, launching, resonating, deleting
 * (`/api/orbit/v1/launches`, the `Launch` contract).
 */

export type Launch = typeof LaunchSchema.Type
export type { FieldWindow }

const decodeLaunch = Schema.decodeUnknownSync(LaunchSchema)
const decodeField = Schema.decodeUnknownSync(Schema.Array(LaunchSchema))
const encodeNewLaunch = Schema.encodeSync(NewLaunch)

export const launchKeys = {
  all: ['orbit-launches'] as const,
  /** One cache entry per zoom level. */
  field: (window: FieldWindow) => [...launchKeys.all, 'field', window] as const,
}

const launchPath = (id: string) => `/launches/${encodeURIComponent(id)}`

/** Applies `change` to every cached Field window, so zoom levels never disagree. */
function updateFields(client: QueryClient, change: (field: ReadonlyArray<Launch>) => ReadonlyArray<Launch>) {
  client.setQueriesData<ReadonlyArray<Launch>>({ queryKey: [...launchKeys.all, 'field'] }, (field) =>
    field ? change(field) : field,
  )
}

const swapIn = (client: QueryClient, updated: Launch) =>
  updateFields(client, (field) => field.map((launch) => (launch.id === updated.id ? updated : launch)))

/** `GET /launches?window=`: the Field for one zoom level, in the order the server ranks it. */
export function getField(window: FieldWindow = '7d') {
  return queryOptions({
    queryKey: launchKeys.field(window),
    queryFn: async (): Promise<ReadonlyArray<Launch>> => {
      const { data } = await orbitApi.get<unknown>('/launches', { params: { window } })
      return decodeField(data)
    },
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
      client.invalidateQueries({ queryKey: [...launchKeys.all, 'field'] }),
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

/** `DELETE /launches/:id`: the author removes a launch; it leaves every cached window. */
export function deleteLaunch() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'delete'],
    mutationFn: async (id: string) => {
      await orbitApi.delete(launchPath(id))
      return id
    },
    onSuccess: (id, _input, _result, { client }) =>
      updateFields(client, (field) => field.filter((launch) => launch.id !== id)),
  })
}
