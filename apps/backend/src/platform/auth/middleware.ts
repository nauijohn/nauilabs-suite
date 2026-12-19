import { Effect, Layer, Option, Redacted } from "effect"
import { normalizeEmail, Users } from "../users/services/users.ts"
import { Password } from "./services/password.ts"
import { AccessTokens } from "./services/jwt.ts"
import { InvalidCredentials, Unauthorized } from "./contracts/errors.ts"
import { Authentication, BasicLogin, CurrentUser } from "./security.ts"

/** Verifies the access JWT (signature, alg, iss, aud, exp) and provides CurrentUser. No DB access. */
export const AuthenticationLive = Layer.effect(
  Authentication,
  Effect.gen(function* () {
    const tokens = yield* AccessTokens
    return Authentication.of({
      access: Effect.fn(function* (httpEffect, { credential }) {
        const { userId } = yield* tokens.verify(Redacted.value(credential)).pipe(
          Effect.mapError(() => new Unauthorized({})),
        )
        return yield* Effect.provideService(httpEffect, CurrentUser, { userId })
      }),
    })
  }),
)

/**
 * The Basic strategy's verify step (Passport's `verify(username, password, done)`).
 * Effect has already decoded the header into `credential.username` (string)
 * and `credential.password` (Redacted), splitting on the first ':' only.
 */
export const BasicLoginLive = Layer.effect(
  BasicLogin,
  Effect.gen(function* () {
    const users = yield* Users
    const password = yield* Password
    return BasicLogin.of({
      basic: Effect.fn(function* (httpEffect, { credential }) {
        const found = yield* users.findByEmail(normalizeEmail(credential.username))
        if (Option.isNone(found)) {
          // Same cost as a real check, so "no such account" can't be told
          // apart from "wrong password" by timing.
          yield* password.verifyDummy(credential.password)
          return yield* new InvalidCredentials({})
        }
        const user = found.value
        if (!(yield* password.verify(credential.password, user.passwordHash))) {
          return yield* new InvalidCredentials({})
        }
        return yield* Effect.provideService(httpEffect, CurrentUser, { userId: user.id })
      }),
    })
  }),
)
