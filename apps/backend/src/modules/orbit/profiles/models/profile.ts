import { Schema } from "effect"
import { Model } from "effect/schema"

/**
 * A row of `profiles` in the Orbit database: one planet per platform user.
 * `userId` is the platform `users.id` (no foreign key: that table is in the
 * other database). API responses use `Profile` from the contracts, which adds
 * follower counts.
 */
export class ProfileRow extends Model.Class<ProfileRow>("ProfileRow")({
  userId: Schema.String,
  /** Stored lowercase. */
  handle: Schema.String,
  displayName: Schema.String,
  bio: Schema.NullOr(Schema.String),
  createdAt: Model.DateTimeInsert,
  /** Set when the planet is removed; such rows are invisible to the API. */
  deletedAt: Schema.NullOr(Schema.DateTimeUtcFromString),
}) {}
