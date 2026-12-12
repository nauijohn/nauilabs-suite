import { Effect, Redacted } from "effect"
import { Users } from "../../users/services/users.ts"
import type { SignupPayload } from "../contracts/requests.ts"
import { issueTokens } from "../cookies.ts"
import { Password } from "../services/password.ts"

/** POST /auth/signup — create the user and log them straight in. */
export const signup = Effect.fn("auth.signup")(function* ({ payload }: { readonly payload: typeof SignupPayload.Type }) {
  const passwordHash = yield* (yield* Password).hash(Redacted.make(payload.password))
  const user = yield* (yield* Users).create({ email: payload.email, passwordHash })
  yield* issueTokens(user.id)
  return user
})
