import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"

/**
 * RFC 9457 problems raised by the platform's auth routes and middleware.
 * Clients branch on `type`; the backend raises the classes.
 */

export { problemType }

export class Unauthorized extends HttpApiError.Problem<Unauthorized>()(
  "Unauthorized",
  { type: problemType("unauthorized"), status: 401, title: "Authentication required" },
  {},
) {}

export class InvalidCredentials extends HttpApiError.Problem<InvalidCredentials>()(
  "InvalidCredentials",
  { type: problemType("invalid-credentials"), status: 401, title: "Invalid email or password" },
  {},
) {}

export class RateLimited extends HttpApiError.Problem<RateLimited>()(
  "RateLimited",
  { type: problemType("rate-limited"), status: 429, title: "Too many attempts" },
  { retryAfterSeconds: Schema.Number },
) {}

export class EmailTaken extends HttpApiError.Problem<EmailTaken>()(
  "EmailTaken",
  { type: problemType("email-taken"), status: 409, title: "Email already registered" },
  {},
) {}

export class InvalidRefreshToken extends HttpApiError.Problem<InvalidRefreshToken>()(
  "InvalidRefreshToken",
  { type: problemType("invalid-refresh-token"), status: 401, title: "Session expired, please log in again" },
  {},
) {}

export class EmailNotVerified extends HttpApiError.Problem<EmailNotVerified>()(
  "EmailNotVerified",
  { type: problemType("email-not-verified"), status: 403, title: "Verify your email first" },
  {},
) {}

export class InvalidToken extends HttpApiError.Problem<InvalidToken>()(
  "InvalidToken",
  { type: problemType("invalid-token"), status: 400, title: "Invalid or expired token" },
  {},
) {}
