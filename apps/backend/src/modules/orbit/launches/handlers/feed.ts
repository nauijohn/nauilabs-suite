import { Effect } from "effect"
import type { FeedSort, FieldWindow } from "../contracts/requests.ts"
import { Viewer } from "../../viewer.ts"
import { Launches } from "../services/launches.ts"

/** GET /launches?window=7d|30d|365d|all (default 7d)&sort=latest|trending (default: oldest first) */
export const feed = Effect.fn("orbit.launches.feed")(function* ({
  query,
}: {
  readonly query: { readonly window?: FieldWindow | undefined; readonly sort?: FeedSort | undefined }
}) {
  const { userId } = yield* Viewer
  return yield* (yield* Launches).field(query.window ?? "7d", userId, query.sort)
})
