import { Effect, Option } from "effect"
import { LaunchNotFound } from "../contracts/errors.ts"
import { Viewer } from "../../viewer.ts"
import { Launches } from "../services/launches.ts"

/** GET /launches/:id/echoes: the thread, oldest first. Public; a session fills in `resonatedByMe`. */
export const echoes = Effect.fn("orbit.launches.echoes")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const { userId } = yield* Viewer
  const thread = yield* (yield* Launches).echoes(params.id, userId)
  if (Option.isNone(thread)) return yield* new LaunchNotFound({ id: params.id })
  return thread.value
})
