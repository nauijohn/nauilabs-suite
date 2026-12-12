import { SqliteMigrator } from "@effect/sql-sqlite-bun"
import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { Config, Context, Effect, Layer } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { sqliteLayer } from "../../db.ts"
import { orbitMigrations } from "../../migrations/orbit/sqlite/index.ts"

/**
 * Orbit's own database, separate from the platform one (users, tokens).
 *
 * It is a second `SqlClient` under its own tag, so the type checker keeps the
 * two apart: platform code asks for `SqlClient`, Orbit code for `OrbitSql`.
 * Orbit service layers are wrapped in `withOrbitSql`, which hands them
 * `OrbitSql` *as* `SqlClient` locally, so `SqlModel`/`SqlSchema` work as usual.
 */
export class OrbitSql extends Context.Service<OrbitSql, SqlClient>()("orbit/OrbitSql") {}

/** An Orbit database for a file path (or ":memory:"), migrated. */
export const orbitDbLayer = (filename: string): Layer.Layer<OrbitSql> =>
  Layer.effect(
    OrbitSql,
    Effect.gen(function* () {
      return yield* SqlClient
    }),
  ).pipe(
    Layer.provide(
      SqliteMigrator.layer({ loader: SqliteMigrator.fromRecord(orbitMigrations) }).pipe(
        Layer.orDie,
        Layer.provideMerge(sqliteLayer(filename)),
      ),
    ),
  )

/** Reads `ORBIT_DATABASE_URL` (default `file:data/orbit.sqlite`). Only `file:` is implemented. */
export const OrbitDbLive: Layer.Layer<OrbitSql> = Layer.unwrap(
  Effect.gen(function* () {
    const url = yield* Config.String("ORBIT_DATABASE_URL").pipe(Config.withDefault("file:data/orbit.sqlite"))
    const scheme = url.split(":", 1)[0]
    if (scheme !== "file") {
      return yield* Effect.die(new Error(`Unsupported ORBIT_DATABASE_URL scheme: ${scheme} (only file: is implemented)`))
    }
    const filename = url.slice("file:".length)
    if (filename !== ":memory:") mkdirSync(dirname(filename), { recursive: true })
    return orbitDbLayer(filename)
  }).pipe(Effect.orDie),
)

/** Gives `layer` the Orbit database as its `SqlClient`, for that layer only. */
export const withOrbitSql = <A, E, R>(layer: Layer.Layer<A, E, R>): Layer.Layer<A, E, Exclude<R, SqlClient> | OrbitSql> =>
  layer.pipe(
    Layer.provide(
      Layer.effect(
        SqlClient,
        Effect.gen(function* () {
          return yield* OrbitSql
        }),
      ),
    ),
  ) as never
