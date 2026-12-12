import { Effect } from "effect"
import type { FieldWindow } from "../contracts/requests.ts"
import { Viewer } from "../../viewer.ts"
import { Posts } from "../services/posts.ts"

/** GET /posts?window=7d|30d|365d|all (default 7d) */
export const feed = Effect.fn("orbit.posts.feed")(function* ({ query }: { readonly query: { readonly window?: FieldWindow | undefined } }) {
  const { userId } = yield* Viewer
  return yield* (yield* Posts).field(query.window ?? "7d", userId)
})
