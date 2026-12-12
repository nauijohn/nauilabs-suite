import { Schema } from "effect"

/** Post body: trimmed, 1–280 chars. Validated before the handler runs (400 on failure). */
export const PostContent = Schema.String.check(Schema.isTrimmed(), Schema.isMinLength(1), Schema.isMaxLength(280))

export const NewPost = Schema.Struct({
  // TODO(auth): take authorId from the session once auth exists, not the body.
  authorId: Schema.String,
  content: PostContent,
})
export type NewPost = typeof NewPost.Type
