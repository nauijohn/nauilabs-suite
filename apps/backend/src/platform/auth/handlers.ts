import { Effect, Layer, Option, Redacted } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../api.ts"
import { Users, toPublicUser } from "../users/users.ts"
import { clearAuthCookies, issueTokens, setAccessCookie, setRefreshCookie } from "./cookie.ts"
import { AccessTokens } from "./jwt.ts"
import { RefreshTokens } from "./refresh-tokens.ts"
import { Password } from "./password.ts"
import { InvalidRefreshToken, Unauthorized } from "./schema.ts"
import { CurrentUser, refreshCookie } from "./security.ts"

const AuthLive = HttpApiBuilder.group(Api, "platformAuth", (handlers) =>
  Effect.gen(function* () {
    const users = yield* Users
    const password = yield* Password
    const refreshTokens = yield* RefreshTokens
    const accessTokens = yield* AccessTokens
    const readRefreshCookie = Effect.map(HttpApiBuilder.securityDecode(refreshCookie), Redacted.value)

    return handlers
      .handle("signup", ({ payload }) =>
        Effect.gen(function* () {
          const passwordHash = yield* password.hash(Redacted.make(payload.password))
          const user = yield* users.create({ email: payload.email, passwordHash })
          yield* issueTokens(user.id)
          return toPublicUser(user)
        }),
      )
      .handle("refresh", () =>
        Effect.gen(function* () {
          const token = yield* readRefreshCookie
          const result = token === "" ? ({ _tag: "Invalid" } as const) : yield* refreshTokens.rotate(token)
          if (result._tag !== "Rotated") {
            // Within grace another tab already rotated and the browser holds its
            // fresh cookies; clearing here would log that tab out too.
            if (result._tag !== "ReuseWithinGrace") yield* clearAuthCookies
            return yield* new InvalidRefreshToken({})
          }
          yield* setAccessCookie(yield* accessTokens.sign(result.userId))
          yield* setRefreshCookie(result.token)
        }),
      )
      .handle("logout", () =>
        Effect.gen(function* () {
          const token = yield* readRefreshCookie
          if (token !== "") yield* refreshTokens.revokeFamilyOf(token)
          yield* clearAuthCookies
        }),
      )
  }),
)

const SessionLive = HttpApiBuilder.group(Api, "platformSession", (handlers) =>
  Effect.gen(function* () {
    const users = yield* Users
    return handlers.handle("me", () =>
      Effect.gen(function* () {
        const { userId } = yield* CurrentUser
        const row = yield* users.findById(userId)
        if (Option.isNone(row)) return yield* new Unauthorized({})
        return toPublicUser(row.value)
      }),
    )
  }),
)

export const PlatformLive = Layer.mergeAll(AuthLive, SessionLive)
