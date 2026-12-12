import { Schema } from "effect"

/** Request bodies for /api/orbit/v1/launches routes. */

/** Launch body: trimmed, 1–280 chars. Validated before the handler runs (400 on failure). */
export const LaunchContent = Schema.String.check(Schema.isTrimmed(), Schema.isMinLength(1), Schema.isMaxLength(280))

/** The author is whoever is signed in; the body carries only the words. */
export const NewLaunch = Schema.Struct({ content: LaunchContent })
export type NewLaunch = typeof NewLaunch.Type

/** How far back the Field looks. Wider windows reach further back; there is no paging. */
export const FieldWindow = Schema.Literals(["7d", "30d", "365d", "all"])
export type FieldWindow = typeof FieldWindow.Type

/**
 * The order the feed comes in. `latest` is newest first; `trending` leads
 * with what people are responding to now. Left out, it is oldest first.
 */
export const FeedSort = Schema.Literals(["latest", "trending"])
export type FeedSort = typeof FeedSort.Type
