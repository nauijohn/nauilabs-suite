import { Schema } from "effect"
import { Model } from "effect/schema"

/**
 * A row of `posts` in the Orbit database. One table holds launches, echoes and
 * ripples (`parentId`, with `rootId` the top of the thread) and drifts
 * (`branchedFromId`). API responses use `Post` from the contracts, which adds
 * the author's name and resonance counts.
 */
export const PostId = Schema.String.pipe(Schema.brand("PostId"))
export type PostId = typeof PostId.Type

export class PostRow extends Model.Class<PostRow>("PostRow")({
  id: Model.UuidV4Insert(PostId),
  /** The author's platform user id; must have a profile. */
  authorId: Schema.String,
  content: Schema.String,
  parentId: Schema.NullOr(Schema.String),
  rootId: Schema.NullOr(Schema.String),
  branchedFromId: Schema.NullOr(Schema.String),
  createdAt: Model.DateTimeInsert,
  /** Soft delete: set rows are hidden everywhere. */
  deletedAt: Schema.NullOr(Schema.DateTimeUtcFromString),
}) {}
