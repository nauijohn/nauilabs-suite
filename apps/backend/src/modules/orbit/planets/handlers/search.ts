import { Effect } from "effect"
import { Viewer } from "../../viewer.ts"
import { Planets } from "../services/planets.ts"

/** GET /planets?q=: Observe's search; the newest planets when `q` is empty or missing. */
export const search = Effect.fn("orbit.planets.search")(function* ({ query }: { readonly query: { readonly q?: string | undefined } }) {
  const { userId } = yield* Viewer
  return yield* (yield* Planets).search(query.q ?? "", userId)
})
