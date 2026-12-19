import { Layer } from "effect"
import type { SqlClient } from "effect/sql/SqlClient"
import { MigrationsLive, sqliteLayer } from "../db.ts"
import { constellationDbLayer, type ConstellationSql } from "../modules/constellation/db.ts"
import { orbitDbLayer, type OrbitSql } from "../modules/orbit/db.ts"
import { zenithDbLayer, type ZenithSql } from "../modules/zenith/db.ts"

/** Fresh in-memory database with all migrations applied; new per `Effect.provide`. */
export const DbTest: Layer.Layer<SqlClient> = MigrationsLive.pipe(Layer.provideMerge(sqliteLayer(":memory:")))

/** Fresh in-memory Orbit database, migrated; new per `Effect.provide`. */
export const OrbitDbTest: Layer.Layer<OrbitSql> = orbitDbLayer(":memory:")

/** Fresh in-memory Zenith database, migrated and seeded with the catalogue; new per `Effect.provide`. */
export const ZenithDbTest: Layer.Layer<ZenithSql> = zenithDbLayer(":memory:")

/** Fresh in-memory Constellation database, migrated; new per `Effect.provide`. */
export const ConstellationDbTest: Layer.Layer<ConstellationSql> = constellationDbLayer(":memory:")
