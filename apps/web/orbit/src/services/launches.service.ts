import { NewPost } from '@nauilabs/contracts/orbit/posts/requests'
import { Post } from '@nauilabs/contracts/orbit/posts/responses'
import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { Schema } from 'effect'

import { orbitApi } from '#apis/orbit.api'

/**
 * Launches (posts, on the wire): the Field feed, launching, and resonating.
 * The API keeps generic names: `/api/orbit/v1/posts`, the `Post` contract.
 */

export type Launch = typeof Post.Type

const decodePost = Schema.decodeUnknownSync(Post)
const decodeFeed = Schema.decodeUnknownSync(Schema.Array(Post))
const encodeNewPost = Schema.encodeSync(NewPost)

export const launchKeys = {
  all: ['orbit-launches'] as const,
  field: () => [...launchKeys.all, 'field'] as const,
}

/** `GET /posts`: the Field, in the order the server ranks it. */
export function getField() {
  return queryOptions({
    queryKey: launchKeys.field(),
    queryFn: async (): Promise<ReadonlyArray<Launch>> => {
      const { data } = await orbitApi.get<unknown>('/posts')
      return decodeFeed(data)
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
    onSuccess: (_launch, _input, _result, { client }) => client.invalidateQueries({ queryKey: launchKeys.field() }),
  })
}

/** `POST /posts/:id/like`: swaps the updated launch into the cached Field in place. */
export function resonate() {
  return mutationOptions({
    mutationKey: [...launchKeys.all, 'resonate'],
    mutationFn: async (id: string) => {
      const { data } = await orbitApi.post<unknown>(`/posts/${encodeURIComponent(id)}/like`)
      return decodePost(data)
    },
    onSuccess: (updated, _id, _result, { client }) =>
      client.setQueryData(launchKeys.field(), (field: ReadonlyArray<Launch> | undefined) =>
        field?.map((launch) => (launch.id === updated.id ? updated : launch)),
      ),
  })
}
