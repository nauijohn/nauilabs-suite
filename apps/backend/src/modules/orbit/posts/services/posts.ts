import { Context, DateTime, Effect, Layer, Option, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import type { Fragment } from "effect/sql/Statement"
import { withOrbitSql } from "../../db.ts"
import { NotYourPost, PostNotFound } from "../contracts/errors.ts"
import type { FieldWindow, NewPost } from "../contracts/requests.ts"
import type { Post } from "../contracts/responses.ts"
import { PostRow } from "../models/post.ts"

/** Days each Field window reaches back; `all` has no cutoff. */
const WINDOW_DAYS: Record<Exclude<FieldWindow, "all">, number> = { "7d": 7, "30d": 30, "365d": 365 }

/** One post as the query returns it, before it is shaped into the API's `Post`. */
const PostQueryRow = Schema.Struct({
  id: Schema.String,
  authorId: Schema.String,
  content: Schema.String,
  createdAt: Schema.String,
  authorHandle: Schema.String,
  authorDisplayName: Schema.String,
  likes: Schema.Number,
  likedByMe: Schema.Number,
})
const decodeRows = Schema.decodeUnknownEffect(Schema.Array(PostQueryRow))

const toPost = (row: typeof PostQueryRow.Type): Post => ({
  id: row.id,
  authorId: row.authorId,
  content: row.content,
  createdAt: row.createdAt,
  likes: row.likes,
  likedByMe: row.likedByMe === 1,
  author: { handle: row.authorHandle, displayName: row.authorDisplayName },
})

/**
 * Orbit posts, stored in the Orbit database. Handlers check that the caller
 * has a planet (Profiles.require) before any write reaches here.
 */
export class Posts extends Context.Service<
  Posts,
  {
    /** Top-level, non-deleted posts inside the window, in `rankFeed` order. */
    readonly field: (window: FieldWindow, viewer: Option.Option<string>) => Effect.Effect<ReadonlyArray<Post>>
    readonly findById: (id: string, viewer: Option.Option<string>) => Effect.Effect<Option.Option<Post>>
    readonly create: (authorId: string, input: NewPost) => Effect.Effect<Post>
    /** Resonate; doing it twice is a no-op. None if the post is missing or deleted. */
    readonly like: (id: string, userId: string) => Effect.Effect<Option.Option<Post>>
    /** Take a resonance back; a no-op if there wasn't one. None if the post is missing or deleted. */
    readonly unlike: (id: string, userId: string) => Effect.Effect<Option.Option<Post>>
    /** Soft-delete; only the author may. */
    readonly remove: (id: string, userId: string) => Effect.Effect<void, PostNotFound | NotYourPost>
  }
>()("orbit/Posts") {
  static readonly layer = withOrbitSql(
    Layer.effect(
      Posts,
      Effect.gen(function* () {
        const sql = yield* SqlClient

        const select = (viewer: Option.Option<string>, where: Fragment) =>
          sql`
            SELECT p.id, p.author_id, p.content, p.created_at,
              pr.handle AS author_handle, pr.display_name AS author_display_name,
              (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes,
              EXISTS (SELECT 1 FROM likes l WHERE l.post_id = p.id AND l.user_id = ${Option.getOrElse(viewer, () => "")}) AS liked_by_me
            FROM posts p
            JOIN profiles pr ON pr.user_id = p.author_id
            WHERE p.deleted_at IS NULL AND ${where}
            ORDER BY p.created_at ASC`.pipe(
            Effect.flatMap(decodeRows),
            Effect.map((rows) => rows.map(toPost)),
            Effect.orDie,
          )

        const findById = (id: string, viewer: Option.Option<string>) =>
          select(viewer, sql`p.id = ${id}`).pipe(Effect.map((rows) => Option.fromNullishOr(rows[0])))

        /** True if the post exists and isn't deleted. */
        const live = (id: string) =>
          sql<{ authorId: string }>`SELECT author_id FROM posts WHERE id = ${id} AND deleted_at IS NULL`.pipe(
            Effect.map((rows) => Option.fromNullishOr(rows[0])),
            Effect.orDie,
          )

        const now = Effect.map(DateTime.now, DateTime.formatIso)

        return Posts.of({
          field: Effect.fn("Posts.field")(function* (window, viewer) {
            const cutoff =
              window === "all"
                ? null
                : DateTime.formatIso(DateTime.subtract(yield* DateTime.now, { days: WINDOW_DAYS[window] }))
            const where =
              cutoff === null ? sql`p.parent_id IS NULL` : sql`p.parent_id IS NULL AND p.created_at >= ${cutoff}`
            return rankFeed(yield* select(viewer, where))
          }),
          findById,
          create: Effect.fn("Posts.create")(function* (authorId, input) {
            const row = yield* PostRow.insert
              .makeEffect({ authorId, content: input.content, parentId: null, rootId: null, branchedFromId: null, deletedAt: null })
              .pipe(Effect.orDie)
            const encoded = yield* Schema.encodeEffect(PostRow.insert)(row).pipe(Effect.orDie)
            yield* sql`INSERT INTO posts ${sql.insert(encoded)}`.pipe(Effect.orDie)
            return Option.getOrThrow(yield* findById(row.id, Option.some(authorId)))
          }),
          like: Effect.fn("Posts.like")(function* (id, userId) {
            if (Option.isNone(yield* live(id))) return Option.none()
            const at = yield* now
            yield* sql`INSERT INTO likes (post_id, user_id, created_at) VALUES (${id}, ${userId}, ${at})
                       ON CONFLICT (post_id, user_id) DO NOTHING`.pipe(Effect.orDie)
            return yield* findById(id, Option.some(userId))
          }),
          unlike: Effect.fn("Posts.unlike")(function* (id, userId) {
            if (Option.isNone(yield* live(id))) return Option.none()
            yield* sql`DELETE FROM likes WHERE post_id = ${id} AND user_id = ${userId}`.pipe(Effect.orDie)
            return yield* findById(id, Option.some(userId))
          }),
          remove: Effect.fn("Posts.remove")(function* (id, userId) {
            const found = yield* live(id)
            if (Option.isNone(found)) return yield* new PostNotFound({ id })
            if (found.value.authorId !== userId) return yield* new NotYourPost({ id })
            const at = yield* now
            yield* sql`UPDATE posts SET deleted_at = ${at} WHERE id = ${id}`.pipe(Effect.orDie)
          }),
        })
      }),
    ),
  )
}

/**
 * Decides the order posts appear in the feed.
 *
 * TODO(you): choose the feed ranking. Options:
 *   - chronological (newest first): predictable, what most "following" feeds do
 *   - engagement-weighted (likes decayed by age, à la HN): surfaces good posts,
 *     but older popular posts can crowd out new ones
 * Must not mutate `posts` (return a new array). They arrive oldest first.
 */
export const rankFeed = (posts: ReadonlyArray<Post>): ReadonlyArray<Post> => {
  return posts
}
