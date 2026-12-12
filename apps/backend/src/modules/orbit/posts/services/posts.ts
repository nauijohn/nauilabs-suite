import { Context, Effect, Layer, Option } from "effect"
import type { NewPost } from "../contracts/requests.ts"
import type { Post } from "../contracts/responses.ts"

/**
 * Domain service for Orbit posts. Handlers only translate HTTP <-> domain;
 * swap `layerMemory` for a DB-backed layer later without touching the routes.
 */
export class Posts extends Context.Service<
  Posts,
  {
    readonly feed: Effect.Effect<ReadonlyArray<Post>>
    readonly findById: (id: string) => Effect.Effect<Option.Option<Post>>
    readonly create: (authorId: string, input: NewPost) => Effect.Effect<Post>
    /** Returns the updated post, or None if it doesn't exist. */
    readonly like: (id: string) => Effect.Effect<Option.Option<Post>>
  }
>()("orbit/Posts") {
  static readonly layerMemory = Layer.sync(Posts, () => {
    const store = new Map<string, Post>()
    const seed: Array<Post> = [
      { id: crypto.randomUUID(), authorId: "anthony", content: "Hello, Orbit 👋", likes: 3, createdAt: "2026-12-10T09:00:00.000Z" },
      { id: crypto.randomUUID(), authorId: "naui", content: "Second post on the feed.", likes: 0, createdAt: "2026-12-11T12:30:00.000Z" },
    ]
    for (const p of seed) store.set(p.id, p)

    return Posts.of({
      feed: Effect.sync(() => rankFeed([...store.values()])),
      findById: (id) => Effect.sync(() => Option.fromNullishOr(store.get(id))),
      create: (authorId, input) =>
        Effect.sync(() => {
          const post: Post = {
            id: crypto.randomUUID(),
            authorId,
            content: input.content,
            likes: 0,
            createdAt: new Date().toISOString(),
          }
          store.set(post.id, post)
          return post
        }),
      like: (id) =>
        Effect.sync(() => {
          const existing = store.get(id)
          if (!existing) return Option.none()
          const updated = { ...existing, likes: existing.likes + 1 }
          store.set(id, updated)
          return Option.some(updated)
        }),
    })
  })
}

/**
 * Decides the order posts appear in the feed.
 *
 * TODO(you): choose the feed ranking. Options:
 *   - chronological (newest first): predictable, what most "following" feeds do
 *   - engagement-weighted (likes decayed by age, à la HN): surfaces good posts,
 *     but older popular posts can crowd out new ones
 * Must not mutate `posts` (return a new array).
 */
export const rankFeed = (posts: ReadonlyArray<Post>): ReadonlyArray<Post> => {
  return posts
}
