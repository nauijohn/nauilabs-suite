import { Effect, Option } from "effect"
import { LaunchNotFound } from "../contracts/errors.ts"
import { Viewer } from "../../viewer.ts"
import { Launches } from "../services/launches.ts"

/** GET /launches/:id */
export const get = Effect.fn("orbit.launches.get")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const { userId } = yield* Viewer
  const launch = yield* (yield* Launches).findById(params.id, userId)
  if (Option.isNone(launch)) return yield* new LaunchNotFound({ id: params.id })
  return launch.value
})
