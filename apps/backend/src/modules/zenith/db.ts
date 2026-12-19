import { SqliteMigrator } from "@effect/sql-sqlite-bun"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { Config, Context, Effect, Layer } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { sqliteLayer } from "../../db.ts"
import { zenithMigrations } from "../../migrations/zenith/sqlite/index.ts"

/**
 * Zenith's own database, separate from the platform's and from Orbit's.
 *
 * Same arrangement as Orbit (modules/orbit/db.ts): a second `SqlClient` under
 * its own tag, and `withZenithSql` hands it to Zenith's service layers *as*
 * `SqlClient`, so their queries read like any other.
 */
export class ZenithSql extends Context.Service<ZenithSql, SqlClient>()("zenith/ZenithSql") {}

/** A Zenith database for a file path (or ":memory:"), migrated and seeded with the catalogue. */
export const zenithDbLayer = (filename: string): Layer.Layer<ZenithSql> =>
  Layer.effect(ZenithSql, Effect.service(SqlClient)).pipe(
    Layer.provide(
      SqliteMigrator.layer({ loader: SqliteMigrator.fromRecord(zenithMigrations) }).pipe(
        Layer.orDie,
        Layer.provideMerge(sqliteLayer(filename)),
      ),
    ),
  )

/** Reads `ZENITH_DATABASE_URL` (default `file:data/zenith.sqlite`). Only `file:` is implemented. */
export const ZenithDbLive: Layer.Layer<ZenithSql> = Layer.unwrap(
  Effect.gen(function* () {
    const url = yield* Config.String("ZENITH_DATABASE_URL").pipe(Config.withDefault("file:data/zenith.sqlite"))
    const scheme = url.split(":", 1)[0]
    if (scheme !== "file") {
      return yield* Effect.die(new Error(`Unsupported ZENITH_DATABASE_URL scheme: ${scheme} (only file: is implemented)`))
    }
    const filename = url.slice("file:".length)
    if (filename !== ":memory:") mkdirSync(dirname(filename), { recursive: true })
    return zenithDbLayer(filename)
  }).pipe(Effect.orDie),
)

/** Gives `layer` the Zenith database as its `SqlClient`, for that layer only. */
export const withZenithSql = <A, E, R>(layer: Layer.Layer<A, E, R>): Layer.Layer<A, E, Exclude<R, SqlClient> | ZenithSql> =>
  layer.pipe(Layer.provide(Layer.effect(SqlClient, Effect.service(ZenithSql)))) as never
