import { SqliteClient, SqliteMigrator } from "@effect/sql-sqlite-bun"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { Config, Effect, Layer, String } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { migrations } from "./migrations/sqlite/index.ts"

/**
 * The only module that knows which database engine is in use. Everything else
 * depends on the generic `SqlClient`, so moving to Postgres means adding a
 * `postgres://` branch here plus a `migrations/postgres` set.
 */

/**
 * SQLite client for a file path (or ":memory:"), with foreign keys on to match
 * Postgres. Columns are snake_case in SQL and camelCase in TypeScript; the
 * client converts both ways so models and queries never spell it twice.
 */
export const sqliteLayer = (filename: string): Layer.Layer<SqlClient> =>
  Layer.effectDiscard(
    Effect.gen(function* () {
      const sql = yield* SqlClient
      yield* sql`PRAGMA foreign_keys = ON`
    }),
  ).pipe(Layer.provideMerge(
      SqliteClient.layer({
        filename,
        transformQueryNames: String.camelToSnake,
        transformResultNames: String.snakeToCamel,
      }),
    ), Layer.orDie)

export const SqlLive: Layer.Layer<SqlClient> = Layer.unwrap(
  Effect.gen(function* () {
    const url = yield* Config.String("DATABASE_URL").pipe(Config.withDefault("file:data/dev.sqlite"))
    const scheme = url.split(":", 1)[0]
    if (scheme !== "file") {
      return yield* Effect.die(new Error(`Unsupported DATABASE_URL scheme: ${scheme} (only file: is implemented)`))
    }
    const filename = url.slice("file:".length)
    if (filename !== ":memory:") mkdirSync(dirname(filename), { recursive: true })
    return sqliteLayer(filename)
  }).pipe(Effect.orDie),
)

export const MigrationsLive: Layer.Layer<never, never, SqlClient> = SqliteMigrator.layer({
  loader: SqliteMigrator.fromRecord(migrations),
}).pipe(Layer.orDie)

export const DbLive: Layer.Layer<SqlClient> = MigrationsLive.pipe(Layer.provideMerge(SqlLive))
