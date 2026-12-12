import { describe, expect, test } from "bun:test"
import { Effect, Exit, Layer } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { DbTest, OrbitDbTest } from "../../../test/db.ts"
import { sqliteLayer } from "../../../db.ts"
import { orbitMigrations } from "../../../migrations/orbit/sqlite/index.ts"
import { OrbitSql } from "../db.ts"

const orbitSql = Effect.gen(function* () {
  return yield* OrbitSql
})
const platformSql = Effect.gen(function* () {
  return yield* SqlClient
})

/** Runs raw SQL against a fresh in-memory Orbit database. */
const onOrbit = <A, E>(f: (sql: SqlClient) => Effect.Effect<A, E>) =>
  Effect.runPromise(Effect.flatMap(orbitSql, f).pipe(Effect.provide(OrbitDbTest)) as Effect.Effect<A, E>)

/** Like `onOrbit`, but resolves to the Exit so a failing statement can be asserted on. */
const exitOnOrbit = <A, E>(f: (sql: SqlClient) => Effect.Effect<A, E>) =>
  Effect.runPromise(Effect.exit(Effect.flatMap(orbitSql, f)).pipe(Effect.provide(OrbitDbTest)))

const now = "2026-01-01T00:00:00.000Z"
const planet = (sql: SqlClient, userId: string, handle: string) =>
  sql`INSERT INTO planets (user_id, handle, display_name, bio, created_at, deleted_at)
      VALUES (${userId}, ${handle}, ${handle}, NULL, ${now}, NULL)`
const launch = (sql: SqlClient, id: string, planetId: string, extra: { parentId?: string; rootId?: string; driftedFromId?: string } = {}) =>
  sql`INSERT INTO launches (id, planet_id, content, parent_id, root_id, drifted_from_id, created_at, deleted_at)
      VALUES (${id}, ${planetId}, ${"hi"}, ${extra.parentId ?? null}, ${extra.rootId ?? null}, ${extra.driftedFromId ?? null}, ${now}, NULL)`

describe("orbit database", () => {
  test("uses Orbit's words: planets, launches, resonances, orbits", async () => {
    const rows = await onOrbit((sql) => sql<{ name: string }>`SELECT name FROM sqlite_master WHERE type = 'table'`)
    const names = rows.map((r) => r.name)
    for (const table of ["planets", "launches", "resonances", "orbits"]) expect(names).toContain(table)
    for (const old of ["profiles", "posts", "likes", "follows"]) expect(names).not.toContain(old)
  })

  test("a launch can't be both an echo and a drift", async () => {
    const exit = await exitOnOrbit((sql) =>
      Effect.gen(function* () {
        yield* planet(sql, "u1", "imani")
        yield* launch(sql, "p1", "u1")
        yield* launch(sql, "p2", "u1", { parentId: "p1", rootId: "p1", driftedFromId: "p1" })
      }),
    )
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("parent and root are set together", async () => {
    const exit = await exitOnOrbit((sql) =>
      Effect.gen(function* () {
        yield* planet(sql, "u1", "imani")
        yield* launch(sql, "p1", "u1")
        yield* launch(sql, "p2", "u1", { parentId: "p1" })
      }),
    )
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("a planet can't orbit itself", async () => {
    const exit = await exitOnOrbit((sql) =>
      Effect.gen(function* () {
        yield* planet(sql, "u1", "imani")
        yield* sql`INSERT INTO orbits (satellite_id, planet_id, created_at) VALUES (${"u1"}, ${"u1"}, ${now})`
      }),
    )
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("one resonance per planet per launch", async () => {
    const exit = await exitOnOrbit((sql) =>
      Effect.gen(function* () {
        yield* planet(sql, "u1", "imani")
        yield* launch(sql, "p1", "u1")
        const resonate = sql`INSERT INTO resonances (launch_id, planet_id, created_at) VALUES (${"p1"}, ${"u1"}, ${now})`
        yield* resonate
        yield* resonate
      }),
    )
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("launches need a planet", async () => {
    const exit = await exitOnOrbit((sql) => launch(sql, "p1", "nobody"))
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("the platform database has no orbit tables", async () => {
    const rows = await Effect.runPromise(
      Effect.flatMap(platformSql, (sql) => sql<{ name: string }>`SELECT name FROM sqlite_master WHERE type = 'table'`).pipe(
        Effect.provide(DbTest as Layer.Layer<SqlClient>),
      ),
    )
    expect(rows.map((r) => r.name)).not.toContain("launches")
  })
})

describe("0002_orbit_terms on a database that already ran 0001", () => {
  test("renames tables and columns and keeps every row and constraint", async () => {
    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const sql = yield* SqlClient
        yield* sql`PRAGMA foreign_keys = ON`
        yield* orbitMigrations["0001_orbit_core"]!
        yield* sql`INSERT INTO profiles (user_id, handle, display_name, bio, created_at, deleted_at) VALUES ('u1', 'imani', 'Imani', NULL, ${now}, NULL)`
        yield* sql`INSERT INTO profiles (user_id, handle, display_name, bio, created_at, deleted_at) VALUES ('u2', 'dov', 'Dov', NULL, ${now}, NULL)`
        yield* sql`INSERT INTO posts (id, author_id, content, parent_id, root_id, branched_from_id, created_at, deleted_at) VALUES ('p1', 'u1', 'hello', NULL, NULL, NULL, ${now}, NULL)`
        yield* sql`INSERT INTO likes (post_id, user_id, created_at) VALUES ('p1', 'u2', ${now})`
        yield* sql`INSERT INTO follows (follower_id, followee_id, created_at) VALUES ('u2', 'u1', ${now})`

        yield* orbitMigrations["0002_orbit_terms"]!

        const launches = yield* sql<{ id: string; planetId: string; driftedFromId: string | null }>`SELECT id, planet_id, drifted_from_id FROM launches`
        const resonances = yield* sql<{ launchId: string; planetId: string }>`SELECT launch_id, planet_id FROM resonances`
        const orbits = yield* sql<{ satelliteId: string; planetId: string }>`SELECT satellite_id, planet_id FROM orbits`
        const planets = yield* sql<{ handle: string }>`SELECT handle FROM planets ORDER BY handle`
        const indexes = (yield* sql<{ name: string }>`SELECT name FROM sqlite_master WHERE type = 'index' AND name NOT LIKE 'sqlite_%'`).map((r) => r.name)
        // Foreign keys follow the rename: a launch by an unknown planet is still refused.
        const orphan = yield* Effect.exit(sql`INSERT INTO launches (id, planet_id, content, created_at) VALUES ('p2', 'nobody', 'x', ${now})`)
        return { launches, resonances, orbits, planets, indexes, orphanRefused: Exit.isFailure(orphan) }
      }).pipe(Effect.provide(sqliteLayer(":memory:"))),
    )
    expect(result.launches).toEqual([{ id: "p1", planetId: "u1", driftedFromId: null }])
    expect(result.resonances).toEqual([{ launchId: "p1", planetId: "u2" }])
    expect(result.orbits).toEqual([{ satelliteId: "u2", planetId: "u1" }])
    expect(result.planets.map((p) => p.handle)).toEqual(["dov", "imani"])
    expect(result.orphanRefused).toBe(true)
    for (const name of result.indexes) expect(name).not.toMatch(/^(posts|likes|follows)_/)
    expect(result.indexes).toContain("launches_field_idx")
  })
})
