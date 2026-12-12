import { NewPost } from '@nauilabs/contracts/orbit/posts/requests'
import { Post } from '@nauilabs/contracts/orbit/posts/responses'
import { mutationOptions, queryOptions } from '@tanstack/react-query'
import { Schema } from 'effect'

import { orbitApi } from '#apis/orbit.api'

/** `/api/orbit/v1/posts`: the Field feed, writing a post, and resonating with one. */

export type FieldPost = typeof Post.Type

const decodePost = Schema.decodeUnknownSync(Post)
const decodeFeed = Schema.decodeUnknownSync(Schema.Array(Post))
const encodeNewPost = Schema.encodeSync(NewPost)

export const postKeys = {
  all: ['orbit-posts'] as const,
  feed: () => [...postKeys.all, 'feed'] as const,
}

/** `GET /posts`: the feed, in the order the server ranks it. */
export function getFeed() {
  return queryOptions({
    queryKey: postKeys.feed(),
    queryFn: async (): Promise<ReadonlyArray<FieldPost>> => {
      const { data } = await orbitApi.get<unknown>('/posts')
      return decodeFeed(data)
    },
  })
}

/** `POST /posts`: the signed-in user is the author. Refetches the feed so the server's ranking holds. */
export function createPost() {
  return mutationOptions({
    mutationKey: [...postKeys.all, 'create'],
    mutationFn: async (content: string) => {
      const { data } = await orbitApi.post<unknown>('/posts', encodeNewPost({ content: content.trim() }))
      return decodePost(data)
    },
    onSuccess: (_post, _input, _result, { client }) => client.invalidateQueries({ queryKey: postKeys.feed() }),
  })
}

/** `POST /posts/:id/like`: swaps the updated post into the cached feed in place. */
export function resonate() {
  return mutationOptions({
    mutationKey: [...postKeys.all, 'resonate'],
    mutationFn: async (id: string) => {
      const { data } = await orbitApi.post<unknown>(`/posts/${encodeURIComponent(id)}/like`)
      return decodePost(data)
    },
    onSuccess: (updated, _id, _result, { client }) =>
      client.setQueryData(postKeys.feed(), (feed: ReadonlyArray<FieldPost> | undefined) =>
        feed?.map((post) => (post.id === updated.id ? updated : post)),
      ),
  })
}
