import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"

/**
 * Platform auth contract: shared schemas and RFC 9457 problems.
 * Endpoints live in api.ts; middleware tags in security.ts.
 */

const problem = (slug: string) => `https://nauilabs.dev/problems/${slug}`

/** Public view of a user. The password hash never leaves the Users service. */
export const User = Schema.Struct({
  id: Schema.String,
  email: Schema.String,
  emailVerified: Schema.Boolean,
  createdAt: Schema.String,
})
export type User = typeof User.Type

export class EmailTaken extends HttpApiError.Problem<EmailTaken>()(
  "EmailTaken",
  { type: problem("email-taken"), status: 409, title: "Email already registered" },
  {},
) {}

export class InvalidCredentials extends HttpApiError.Problem<InvalidCredentials>()(
  "InvalidCredentials",
  { type: problem("invalid-credentials"), status: 401, title: "Invalid email or password" },
  {},
) {}

export class Unauthorized extends HttpApiError.Problem<Unauthorized>()(
  "Unauthorized",
  { type: problem("unauthorized"), status: 401, title: "Authentication required" },
  {},
) {}

export class InvalidRefreshToken extends HttpApiError.Problem<InvalidRefreshToken>()(
  "InvalidRefreshToken",
  { type: problem("invalid-refresh-token"), status: 401, title: "Session expired, please log in again" },
  {},
) {}

export class EmailNotVerified extends HttpApiError.Problem<EmailNotVerified>()(
  "EmailNotVerified",
  { type: problem("email-not-verified"), status: 403, title: "Verify your email first" },
  {},
) {}

export class InvalidToken extends HttpApiError.Problem<InvalidToken>()(
  "InvalidToken",
  { type: problem("invalid-token"), status: 400, title: "Invalid or expired token" },
  {},
) {}

export class RateLimited extends HttpApiError.Problem<RateLimited>()(
  "RateLimited",
  { type: problem("rate-limited"), status: 429, title: "Too many attempts" },
  { retryAfterSeconds: Schema.Number },
) {}

/** Decoded through trim (surrounding spaces accepted), then format-checked. Lowercasing happens in Users. */
export const Email = Schema.Trim.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(254),
  Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
)

/** 8–128 chars. The cap bounds hashing cost. */
export const PasswordInput = Schema.String.check(Schema.isMinLength(8), Schema.isMaxLength(128))

export const SignupPayload = Schema.Struct({ email: Email, password: PasswordInput })
