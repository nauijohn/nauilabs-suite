import { Schema } from "effect"

/** Request bodies for /api/orbit/v1/profiles routes. */

/** 3–20 letters, digits or underscores. Any case is accepted; the server stores it lowercase. */
export const Handle = Schema.String.check(Schema.isPattern(/^[A-Za-z0-9_]{3,20}$/))

/** The name people see. Trimmed, 1–50 chars. */
export const DisplayName = Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(50))

/** Up to 160 chars. */
export const Bio = Schema.Trim.check(Schema.isMaxLength(160))

/** Setting up your planet. */
export const NewProfile = Schema.Struct({
  handle: Handle,
  displayName: DisplayName,
  bio: Schema.optional(Bio),
})
export type NewProfile = typeof NewProfile.Type
