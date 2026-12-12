import { describe, expect, test } from "bun:test"
import { Effect, Exit, Layer } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { DbTest, OrbitDbTest } from "../../../test/db.ts"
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
const profile = (sql: SqlClient, userId: string, handle: string) =>
  sql`INSERT INTO profiles (user_id, handle, display_name, bio, created_at, deleted_at)
      VALUES (${userId}, ${handle}, ${handle}, NULL, ${now}, NULL)`
const post = (sql: SqlClient, id: string, authorId: string, extra: { parentId?: string; rootId?: string; branchedFromId?: string } = {}) =>
  sql`INSERT INTO posts (id, author_id, content, parent_id, root_id, branched_from_id, created_at, deleted_at)
      VALUES (${id}, ${authorId}, ${"hi"}, ${extra.parentId ?? null}, ${extra.rootId ?? null}, ${extra.branchedFromId ?? null}, ${now}, NULL)`

describe("orbit database", () => {
  test("creates profiles, posts, likes, follows", async () => {
    const rows = await onOrbit((sql) => sql<{ name: string }>`SELECT name FROM sqlite_master WHERE type = 'table'`)
    const names = rows.map((r) => r.name)
    for (const table of ["profiles", "posts", "likes", "follows"]) expect(names).toContain(table)
  })

  test("a post can't be both a reply and a drift", async () => {
    const exit = await exitOnOrbit((sql) =>
      Effect.gen(function* () {
        yield* profile(sql, "u1", "imani")
        yield* post(sql, "p1", "u1")
        yield* post(sql, "p2", "u1", { parentId: "p1", rootId: "p1", branchedFromId: "p1" })
      }),
    )
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("parent and root are set together", async () => {
    const exit = await exitOnOrbit((sql) =>
      Effect.gen(function* () {
        yield* profile(sql, "u1", "imani")
        yield* post(sql, "p1", "u1")
        yield* post(sql, "p2", "u1", { parentId: "p1" })
      }),
    )
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("you can't follow yourself", async () => {
    const exit = await exitOnOrbit((sql) =>
      Effect.gen(function* () {
        yield* profile(sql, "u1", "imani")
        yield* sql`INSERT INTO follows (follower_id, followee_id, created_at) VALUES (${"u1"}, ${"u1"}, ${now})`
      }),
    )
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("one like per person per post", async () => {
    const exit = await exitOnOrbit((sql) =>
      Effect.gen(function* () {
        yield* profile(sql, "u1", "imani")
        yield* post(sql, "p1", "u1")
        const like = sql`INSERT INTO likes (post_id, user_id, created_at) VALUES (${"p1"}, ${"u1"}, ${now})`
        yield* like
        yield* like
      }),
    )
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("posts need a profile", async () => {
    const exit = await exitOnOrbit((sql) => post(sql, "p1", "nobody"))
    expect(Exit.isFailure(exit)).toBe(true)
  })

  test("the platform database has no orbit tables", async () => {
    const rows = await Effect.runPromise(
      Effect.flatMap(platformSql, (sql) => sql<{ name: string }>`SELECT name FROM sqlite_master WHERE type = 'table'`).pipe(
        Effect.provide(DbTest as Layer.Layer<SqlClient>),
      ),
    )
    expect(rows.map((r) => r.name)).not.toContain("posts")
  })
})
