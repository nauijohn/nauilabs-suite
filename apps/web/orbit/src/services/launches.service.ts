import { FieldWindow, NewPost } from '@nauilabs/contracts/orbit/posts/requests'
import { Post } from '@nauilabs/contracts/orbit/posts/responses'
import { type QueryClient, mutationOptions, queryOptions } from '@tanstack/react-query'
import { Schema } from 'effect'

import { orbitApi } from '#apis/orbit.api'

/**
 * Launches (posts, on the wire): the Field, launching, resonating, deleting.
 * The API keeps generic names: `/api/orbit/v1/posts`, the `Post` contract.
 */

export type Launch = typeof Post.Type
export type { FieldWindow }

const decodePost = Schema.decodeUnknownSync(Post)
const decodeField = Schema.decodeUnknownSync(Schema.Array(Post))
const encodeNewPost = Schema.encodeSync(NewPost)

export const launchKeys = {
  all: ['orbit-launches'] as const,
  /** One cache entry per zoom level. */
  field: (window: FieldWindow) => [...launchKeys.all, 'field', window] as const,
}

const postPath = (id: string) => `/posts/${encodeURIComponent(id)}`

/** Applies `change` to every cached Field window, so zoom levels never disagree. */
function updateFields(client: QueryClient, change: (field: ReadonlyArray<Launch>) => ReadonlyArray<Launch>) {
  client.setQueriesData<ReadonlyArray<Launch>>({ queryKey: [...launchKeys.all, 'field'] }, (field) =>
    field ? change(field) : field,
  )
}

const swapIn = (client: QueryClient, updated: Launch) =>
  updateFields(client, (field) => field.map((launch) => (launch.id === updated.id ? updated : launch)))

/** `GET /posts?window=`: the Field for one zoom level, in the order the server ranks it. */
export function getField(window: FieldWindow = '7d') {
  return queryOptions({
    queryKey: launchKeys.field(window),
    queryFn: async (): Promise<ReadonlyArray<Launch>> => {
      const { data } = await orbitApi.get<unknown>('/posts', { params: { window } })
      return decodeField(data)
    },
  })
}

/** `POST /posts`: the signed-in user is the author. Refetches the Field so the server's ranking holds. */
export function createLaunch() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'create'],
    mutationFn: async (content: string) => {
      const { data } = await orbitApi.post<unknown>('/posts', encodeNewPost({ content: content.trim() }))
      return decodePost(data)
    },
    onSuccess: (_launch, _input, _result, { client }) =>
      client.invalidateQueries({ queryKey: [...launchKeys.all, 'field'] }),
  })
}

/** `POST /posts/:id/like`: resonate. Swaps the updated launch into every cached window. */
export function resonate() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'resonate'],
    mutationFn: async (id: string) => decodePost((await orbitApi.post<unknown>(`${postPath(id)}/like`)).data),
    onSuccess: (updated, _id, _result, { client }) => swapIn(client, updated),
  })
}

/** `DELETE /posts/:id/like`: take a resonance back. */
export function unresonate() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'unresonate'],
    mutationFn: async (id: string) => decodePost((await orbitApi.delete<unknown>(`${postPath(id)}/like`)).data),
    onSuccess: (updated, _id, _result, { client }) => swapIn(client, updated),
  })
}

/** `DELETE /posts/:id`: the author removes a launch; it leaves every cached window. */
export function deleteLaunch() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'delete'],
    mutationFn: async (id: string) => {
      await orbitApi.delete(postPath(id))
      return id
    },
    onSuccess: (id, _input, _result, { client }) =>
      updateFields(client, (field) => field.filter((launch) => launch.id !== id)),
  })
}
