import { Effect } from "effect"
import { SqlClient } from "effect/sql/SqlClient"

/**
 * SQLite migrations, keyed `<id>_<name>` and run in id order.
 *
 * Portable-SQL rules (see the design doc): app-generated UUIDs and ISO-8601
 * UTC TEXT timestamps; no booleans (nullable timestamps instead), no
 * AUTOINCREMENT/rowid. A Postgres set can live beside this folder later.
 */
export const migrations: Record<string, Effect.Effect<void, unknown, SqlClient>> = {
  "0001_users_refresh_tokens": Effect.gen(function* () {
    const sql = yield* SqlClient
    yield* sql`CREATE TABLE users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      email_verified_at TEXT NULL,
      created_at TEXT NOT NULL
    )`
    yield* sql`CREATE TABLE refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      family_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      used_at TEXT NULL,
      revoked_at TEXT NULL
    )`
    yield* sql`CREATE INDEX refresh_tokens_family_idx ON refresh_tokens (family_id)`
    yield* sql`CREATE INDEX refresh_tokens_user_idx ON refresh_tokens (user_id)`
  }),
}
