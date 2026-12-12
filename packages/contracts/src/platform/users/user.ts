import { Schema } from "effect"
import { Model } from "effect/schema"

export const UserId = Schema.String.pipe(Schema.brand("UserId"))
export type UserId = typeof UserId.Type

/**
 * A suite-wide user. One declaration, several variants:
 *   User           row as read from the database (select)
 *   User.insert    what `Users.create` writes (id and createdAt generated)
 *   User.json      what the API returns: no passwordHash, by construction
 */
export class User extends Model.Class<User>("User")({
  id: Model.UuidV4Insert(UserId),
  /** Stored normalized (trimmed, lowercased) by the Users service. */
  email: Schema.String,
  /** Never leaves the server: absent from every JSON variant. */
  passwordHash: Schema.String.pipe(Model.FieldOnly(["select", "insert", "update"])),
  /** Null until the email is verified. A timestamp, not a boolean, so it's portable and auditable. */
  emailVerifiedAt: Schema.NullOr(Schema.DateTimeUtcFromString).pipe(Model.FieldExcept(["jsonCreate", "jsonUpdate"])),
  createdAt: Model.DateTimeInsert,
}) {}

/** The public user, derived from the model's JSON variant (no passwordHash). */
export const UserResponse = User.json
export type UserResponse = typeof UserResponse.Type
