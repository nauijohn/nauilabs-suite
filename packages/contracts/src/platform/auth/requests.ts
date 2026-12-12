import { Schema } from "effect"

/** Request bodies for /api/platform/v1/auth routes. */

/** Decoded through trim (surrounding spaces accepted), then format-checked. Lowercasing happens in Users. */
export const Email = Schema.Trim.check(
  Schema.isMinLength(1),
  Schema.isMaxLength(254),
  Schema.isPattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
)

/** 8–128 chars. The cap bounds hashing cost. */
export const PasswordInput = Schema.String.check(Schema.isMinLength(8), Schema.isMaxLength(128))

export const SignupPayload = Schema.Struct({ email: Email, password: PasswordInput })
