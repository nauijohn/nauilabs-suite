import { Effect } from "effect"
import { Posts } from "../services/posts.ts"

/** GET /posts */
export const feed = Effect.fn("tangent.posts.feed")(function* () {
  return yield* (yield* Posts).feed
})
