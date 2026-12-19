import { Effect } from "effect"
import { SqlClient } from "effect/sql/SqlClient"

/**
 * Migrations for Constellation's own database (see modules/constellation/db.ts),
 * keyed `<id>_<name>` and run in id order. Same portable-SQL rules as the other
 * sets: app-generated ids and ISO-8601 UTC TEXT timestamps. `user_id`s are
 * platform `users.id` values: that table lives in another database, so nothing
 * here can reference it.
 */
export const constellationMigrations: Record<string, Effect.Effect<void, unknown, SqlClient>> = {
  "0001_constellation_core": Effect.gen(function* () {
    const sql = yield* SqlClient
    // `seq` counts the changes made to the board: each one takes the next number.
    yield* sql`CREATE TABLE boards (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      owner_id TEXT NOT NULL,
      invite_code TEXT NOT NULL UNIQUE,
      seq INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`
    // `name` is what the member chose to be called on this board.
    yield* sql`CREATE TABLE board_members (
      board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      colour INTEGER NOT NULL,
      joined_at TEXT NOT NULL,
      UNIQUE (board_id, user_id)
    )`
    yield* sql`CREATE INDEX board_members_user_idx ON board_members (user_id)`
    // `position` orders lists on a board and cards in a list; only its order matters.
    yield* sql`CREATE TABLE lists (
      id TEXT PRIMARY KEY,
      board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      position REAL NOT NULL
    )`
    yield* sql`CREATE INDEX lists_board_idx ON lists (board_id, position)`
    yield* sql`CREATE TABLE cards (
      id TEXT PRIMARY KEY,
      board_id TEXT NOT NULL REFERENCES boards(id) ON DELETE CASCADE,
      list_id TEXT NOT NULL REFERENCES lists(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      position REAL NOT NULL,
      version INTEGER NOT NULL DEFAULT 1,
      created_by TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`
    yield* sql`CREATE INDEX cards_list_idx ON cards (list_id, position)`
    yield* sql`CREATE INDEX cards_board_idx ON cards (board_id)`
  }),
}
