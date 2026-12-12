import { Schema } from "effect"
import { Model } from "effect/schema"
import { UserId } from "../../users/models/user.ts"

/**
 * One link in a login's refresh chain. `id` is SHA-256(token): the raw token
 * is never stored. All tokens from one login share a `familyId`, so a replayed
 * token can revoke the whole chain. Server-only: there is no JSON variant use.
 */
export class RefreshToken extends Model.Class<RefreshToken>("RefreshToken")({
  id: Schema.String,
  userId: UserId,
  familyId: Schema.String,
  createdAt: Model.DateTimeInsert,
  expiresAt: Schema.DateTimeUtcFromString,
  usedAt: Schema.NullOr(Schema.DateTimeUtcFromString),
  revokedAt: Schema.NullOr(Schema.DateTimeUtcFromString),
}) {}
