import { Clock, Config, Context, Data, Effect, Layer, Redacted } from "effect"
import { jwtVerify, SignJWT } from "jose"

export const ACCESS_TTL_SECONDS = 900
const ISSUER = "nauilabs"
const AUDIENCE = "nauilabs-web"

/** Internal: any reason an access token is not acceptable. Mapped to 401 by the middleware. */
export class InvalidAccessToken extends Data.TaggedError("InvalidAccessToken")<{ readonly cause?: unknown }> {}

/** Signs and verifies the short-lived JWT access token (HS256). Time comes from Clock. */
export class AccessTokens extends Context.Service<
  AccessTokens,
  {
    readonly sign: (userId: string) => Effect.Effect<string>
    readonly verify: (token: string) => Effect.Effect<{ readonly userId: string }, InvalidAccessToken>
  }
>()("platform/AccessTokens") {
  static readonly make = (secret: Redacted.Redacted<string>) => {
    const key = new TextEncoder().encode(Redacted.value(secret))
    return AccessTokens.of({
      sign: (userId) =>
        Effect.flatMap(Clock.currentTimeMillis, (ms) => {
          const iat = Math.floor(ms / 1000)
          return Effect.promise(() =>
            new SignJWT({})
              .setProtectedHeader({ alg: "HS256", typ: "JWT" })
              .setSubject(userId)
              .setIssuer(ISSUER)
              .setAudience(AUDIENCE)
              .setIssuedAt(iat)
              .setExpirationTime(iat + ACCESS_TTL_SECONDS)
              .sign(key),
          )
        }),
      verify: (token) =>
        Effect.flatMap(Clock.currentTimeMillis, (ms) =>
          Effect.tryPromise({
            try: () =>
              jwtVerify(token, key, {
                algorithms: ["HS256"],
                issuer: ISSUER,
                audience: AUDIENCE,
                currentDate: new Date(ms),
                requiredClaims: ["sub", "exp"],
              }),
            catch: (cause) => new InvalidAccessToken({ cause }),
          }),
        ).pipe(
          Effect.flatMap(({ payload }) =>
            typeof payload.sub === "string" && payload.sub.length > 0
              ? Effect.succeed({ userId: payload.sub })
              : Effect.fail(new InvalidAccessToken({})),
          ),
        ),
    })
  }

  /** Reads JWT_SECRET (required, ≥ 32 bytes). The server refuses to start without it. */
  static readonly layer = Layer.effect(
    AccessTokens,
    Effect.gen(function* () {
      const secret = yield* Config.Redacted("JWT_SECRET")
      if (new TextEncoder().encode(Redacted.value(secret)).length < 32) {
        return yield* Effect.die(new Error("JWT_SECRET must be at least 32 bytes"))
      }
      return AccessTokens.make(secret)
    }),
  )

  static readonly layerTest = (secret = "x".repeat(32)) => Layer.succeed(AccessTokens, AccessTokens.make(Redacted.make(secret)))
}
