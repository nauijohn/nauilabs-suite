import { Effect, Option } from "effect"
import { Users } from "../../users/services/users.ts"
import { issueTokens } from "../cookies.ts"
import { CurrentUser } from "../security.ts"

/** POST /auth/login — BasicLogin already verified the password; trade it for cookies. */
export const login = Effect.fn("auth.login")(function* () {
  const { userId } = yield* CurrentUser
  yield* issueTokens(userId) // a new refresh family per login
  const row = yield* (yield* Users).findById(userId)
  if (Option.isNone(row)) return yield* Effect.die(new Error("authenticated user vanished"))
  return row.value
})
