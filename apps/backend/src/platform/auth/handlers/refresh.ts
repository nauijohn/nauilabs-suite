import { Effect } from "effect"
import { InvalidRefreshToken } from "../contracts/errors.ts"
import { clearAuthCookies, readRefreshCookie, setAccessCookie, setRefreshCookie } from "../cookies.ts"
import { AccessTokens } from "../services/jwt.ts"
import { RefreshTokens } from "../services/refresh-tokens.ts"

/** POST /auth/refresh — rotate the refresh token, re-issue the access token. */
export const refresh = Effect.fn("auth.refresh")(function* () {
  const token = yield* readRefreshCookie
  const result = token === "" ? ({ _tag: "Invalid" } as const) : yield* (yield* RefreshTokens).rotate(token)
  if (result._tag !== "Rotated") {
    // Within grace another tab already rotated and the browser holds its
    // fresh cookies; clearing here would log that tab out too.
    if (result._tag !== "ReuseWithinGrace") yield* clearAuthCookies
    return yield* new InvalidRefreshToken({})
  }
  yield* setAccessCookie(yield* (yield* AccessTokens).sign(result.userId))
  yield* setRefreshCookie(result.token)
})
