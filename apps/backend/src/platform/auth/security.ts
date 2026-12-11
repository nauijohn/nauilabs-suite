import { Context } from "effect"
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api"
import { Unauthorized } from "./schema.ts"

/**
 * Passport-style strategies as Effect security middleware. Each middleware
 * declares the credential schemes it accepts (documented in OpenAPI) and
 * provides `CurrentUser` to the endpoints behind it.
 */

/** Short-lived JWT, sent to every app under /api. */
export const accessCookie = HttpApiSecurity.apiKey({ in: "cookie", key: "access_token" })
/** Opaque rotating token, only ever sent to /api/platform/v1/auth. */
export const refreshCookie = HttpApiSecurity.apiKey({ in: "cookie", key: "refresh_token" })

/** Who is calling. Deliberately just the id: load anything else from Users. */
export class CurrentUser extends Context.Service<CurrentUser, { readonly userId: string }>()("platform/CurrentUser") {}

/** Requires a valid access-token cookie. Verifies the JWT without touching the DB. */
export class Authentication extends HttpApiMiddleware.Service<Authentication, { provides: CurrentUser }>()(
  "platform/Authentication",
  { error: Unauthorized, security: { access: accessCookie } },
) {}
