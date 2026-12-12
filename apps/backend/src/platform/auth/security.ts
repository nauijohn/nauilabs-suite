import { Context } from "effect"
import { HttpApiMiddleware, HttpApiSecurity } from "effect/http-api"
import { InvalidCredentials, RateLimited, Unauthorized } from "./contracts/errors.ts"

/**
 * Passport-style strategies as Effect security middleware. Each middleware
 * declares the credential schemes it accepts (documented in OpenAPI) and
 * provides `CurrentUser` to the endpoints behind it. Implementations live in
 * ./middleware.ts.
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

/**
 * Email + password via `Authorization: Basic`, used only by the login
 * endpoint, which trades it for cookies. Like Passport's LocalStrategy.
 */
export class BasicLogin extends HttpApiMiddleware.Service<BasicLogin, { provides: CurrentUser }>()("platform/BasicLogin", {
  error: [InvalidCredentials, RateLimited],
  security: { basic: HttpApiSecurity.basic },
}) {}
