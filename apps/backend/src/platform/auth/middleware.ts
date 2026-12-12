import { Effect, Layer, Redacted } from "effect"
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
        // TODO(you): verify the credentials and provide CurrentUser.
        //
        // You have: credential.username (the email as typed), credential.password (Redacted),
        //           users.findByEmail(email) -> Option<User>
        //           password.verify(plain, row.passwordHash) -> boolean
        //           password.verifyDummy(plain) -> false   (same cost as a real verify)
        //
        // It must:
        //   1. normalize the email (normalizeEmail)
        //   2. unknown user  -> run verifyDummy, then fail InvalidCredentials
        //                       (so "no such account" takes as long as "wrong password")
        //   3. wrong password -> fail InvalidCredentials
        //   4. success       -> return yield* Effect.provideService(httpEffect, CurrentUser, { userId: row.id })
        //
        // Return errors with `return yield* new InvalidCredentials({})`.
        void users, void password, void credential, void normalizeEmail, void Redacted
        return yield* new InvalidCredentials({})
      }),
    })
  }),
)
