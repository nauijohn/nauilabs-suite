import { Effect } from "effect"
import type { NewPost } from "../contracts/requests.ts"
import { Posts } from "../services/posts.ts"

/** POST /posts */
export const create = Effect.fn("tangent.posts.create")(function* ({ payload }: { readonly payload: NewPost }) {
  return yield* (yield* Posts).create(payload)
})
