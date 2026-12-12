import { Effect } from "effect"
import { clearAuthCookies, readRefreshCookie } from "../cookies.ts"
import { RefreshTokens } from "../services/refresh-tokens.ts"

/** POST /auth/logout — idempotent: revoke this login's refresh family if any, clear cookies. */
export const logout = Effect.fn("auth.logout")(function* () {
  const token = yield* readRefreshCookie
  if (token !== "") yield* (yield* RefreshTokens).revokeFamilyOf(token)
  yield* clearAuthCookies
})
