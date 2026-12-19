import { SqliteMigrator } from "@effect/sql-sqlite-bun"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { Config, Context, Effect, Layer } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { sqliteLayer } from "../../db.ts"
import { constellationMigrations } from "../../migrations/constellation/sqlite/index.ts"

/**
 * Constellation's own database, separate from the platform's and the other apps'.
 *
 * Same arrangement as Orbit (modules/orbit/db.ts): a second `SqlClient` under
 * its own tag, and `withConstellationSql` hands it to Constellation's service layers *as*
 * `SqlClient`, so their queries read like any other.
 */
export class ConstellationSql extends Context.Service<ConstellationSql, SqlClient>()("constellation/ConstellationSql") {}

/** A Constellation database for a file path (or ":memory:"), migrated. */
export const constellationDbLayer = (filename: string): Layer.Layer<ConstellationSql> =>
  Layer.effect(ConstellationSql, Effect.service(SqlClient)).pipe(
    Layer.provide(
      SqliteMigrator.layer({ loader: SqliteMigrator.fromRecord(constellationMigrations) }).pipe(
        Layer.orDie,
        Layer.provideMerge(sqliteLayer(filename)),
      ),
    ),
  )

/** Reads `CONSTELLATION_DATABASE_URL` (default `file:data/constellation.sqlite`). Only `file:` is implemented. */
export const ConstellationDbLive: Layer.Layer<ConstellationSql> = Layer.unwrap(
  Effect.gen(function* () {
    const url = yield* Config.String("CONSTELLATION_DATABASE_URL").pipe(Config.withDefault("file:data/constellation.sqlite"))
    const scheme = url.split(":", 1)[0]
    if (scheme !== "file") {
      return yield* Effect.die(new Error(`Unsupported CONSTELLATION_DATABASE_URL scheme: ${scheme} (only file: is implemented)`))
    }
    const filename = url.slice("file:".length)
    if (filename !== ":memory:") mkdirSync(dirname(filename), { recursive: true })
    return constellationDbLayer(filename)
  }).pipe(Effect.orDie),
)

/** Gives `layer` the Constellation database as its `SqlClient`, for that layer only. */
export const withConstellationSql = <A, E, R>(layer: Layer.Layer<A, E, R>): Layer.Layer<A, E, Exclude<R, SqlClient> | ConstellationSql> =>
  layer.pipe(Layer.provide(Layer.effect(SqlClient, Effect.service(ConstellationSql)))) as never
