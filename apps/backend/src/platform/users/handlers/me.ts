import { Effect, Option } from "effect"
import { Unauthorized } from "../../auth/contracts/errors.ts"
import { CurrentUser } from "../../auth/security.ts"
import { Users } from "../services/users.ts"

/** GET /users/me — the caller's own record. A deleted user's token is treated as logged out. */
export const me = Effect.fn("users.me")(function* () {
  const { userId } = yield* CurrentUser
  const row = yield* (yield* Users).findById(userId)
  if (Option.isNone(row)) return yield* new Unauthorized({})
  return row.value
})
