import { Schema } from "effect"

export const Post = Schema.Struct({
  id: Schema.String,
  authorId: Schema.String,
  content: Schema.String,
  likes: Schema.Number,
  /** ISO-8601 timestamp. */
  createdAt: Schema.String,
})
export type Post = typeof Post.Type
