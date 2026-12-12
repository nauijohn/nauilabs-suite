import { Schema } from "effect"

export const Post = Schema.Struct({
  id: Schema.String,
  authorId: Schema.String,
  content: Schema.String,
  /** How many people resonated with it. */
  likes: Schema.Number,
  /** Whether the person asking resonated with it; always false when signed out. */
  likedByMe: Schema.Boolean,
  /** How the author is shown. */
  author: Schema.Struct({ handle: Schema.String, displayName: Schema.String }),
  /** ISO-8601 timestamp. */
  createdAt: Schema.String,
})
export type Post = typeof Post.Type
