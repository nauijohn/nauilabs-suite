import { Effect, Redacted } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { AppConfig } from "../config.ts"
import { AccessTokens } from "./services/jwt.ts"
import { REFRESH_TTL_MS, RefreshTokens } from "./services/refresh-tokens.ts"
import { accessCookie, refreshCookie } from "./security.ts"

const ACCESS_PATH = "/api"
const REFRESH_PATH = "/api/platform/v1/auth"

/** Sets the access-token cookie (15 min, every app). */
export const setAccessCookie = Effect.fnUntraced(function* (jwt: string) {
  const config = yield* AppConfig
  yield* HttpApiBuilder.securitySetCookie(accessCookie, jwt, {
    path: ACCESS_PATH,
    sameSite: "lax",
    httpOnly: true,
    secure: config.cookieSecure,
    maxAge: "15 minutes",
  })
})

/** Sets the refresh-token cookie (30 days, auth endpoints only). */
export const setRefreshCookie = Effect.fnUntraced(function* (token: string) {
  const config = yield* AppConfig
  yield* HttpApiBuilder.securitySetCookie(refreshCookie, token, {
    path: REFRESH_PATH,
    sameSite: "strict",
    httpOnly: true,
    secure: config.cookieSecure,
    maxAge: `${REFRESH_TTL_MS} millis`,
  })
})

/** Logs the browser in: new access JWT + a refresh token (new family unless given). */
export const issueTokens = (userId: string, familyId?: string) =>
  Effect.gen(function* () {
    const access = yield* (yield* AccessTokens).sign(userId)
    const refresh = yield* (yield* RefreshTokens).issue(userId, familyId)
    yield* setAccessCookie(access)
    yield* setRefreshCookie(refresh)
  })

/** Expires both auth cookies on their own paths. */
export const clearAuthCookies = Effect.gen(function* () {
  const config = yield* AppConfig
  const expired = { httpOnly: true, secure: config.cookieSecure, expires: new Date(0), maxAge: 0 }
  yield* HttpApiBuilder.securitySetCookie(accessCookie, "", { ...expired, path: ACCESS_PATH, sameSite: "lax" })
  yield* HttpApiBuilder.securitySetCookie(refreshCookie, "", { ...expired, path: REFRESH_PATH, sameSite: "strict" })
})

/** The refresh cookie's value, or "" when absent. */
export const readRefreshCookie = Effect.map(HttpApiBuilder.securityDecode(refreshCookie), Redacted.value)
