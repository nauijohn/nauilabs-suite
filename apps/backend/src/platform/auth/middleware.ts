import { Effect, Layer, Redacted } from "effect"
import { AccessTokens } from "./jwt.ts"
import { Unauthorized } from "./schema.ts"
import { Authentication, CurrentUser } from "./security.ts"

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
