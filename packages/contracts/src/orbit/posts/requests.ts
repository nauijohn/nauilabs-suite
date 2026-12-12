import { Schema } from "effect"

/** Request bodies for /api/orbit/v1/posts routes. */

/** Post body: trimmed, 1–280 chars. Validated before the handler runs (400 on failure). */
export const PostContent = Schema.String.check(Schema.isTrimmed(), Schema.isMinLength(1), Schema.isMaxLength(280))

/** The author is whoever is signed in; the body carries only the words. */
export const NewPost = Schema.Struct({ content: PostContent })
export type NewPost = typeof NewPost.Type

/** How far back the Field looks. Zooming out widens it; there is no paging. */
export const FieldWindow = Schema.Literals(["7d", "30d", "365d", "all"])
export type FieldWindow = typeof FieldWindow.Type
