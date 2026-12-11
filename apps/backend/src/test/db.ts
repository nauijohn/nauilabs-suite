import { Layer } from "effect"
import type { SqlClient } from "effect/sql/SqlClient"
import { MigrationsLive, sqliteLayer } from "../db.ts"

/** Fresh in-memory database with all migrations applied; new per `Effect.provide`. */
export const DbTest: Layer.Layer<SqlClient> = MigrationsLive.pipe(Layer.provideMerge(sqliteLayer(":memory:")))
