import { describe, expect, test } from "bun:test"
import { Effect, Exit } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { DbTest } from "../test/db.ts"

const run = <A, E>(eff: Effect.Effect<A, E, SqlClient>) => Effect.runPromise(Effect.provide(eff, DbTest))

describe("db", () => {
  test("migrations create users and refresh_tokens", () =>
    run(
      Effect.gen(function* () {
        const sql = yield* SqlClient
        const rows = yield* sql<{ name: string }>`SELECT name FROM sqlite_master WHERE type='table' ORDER BY name`
        expect(rows.map((r) => r.name)).toEqual(expect.arrayContaining(["refresh_tokens", "users"]))
      }),
    ))

  test("foreign keys are enforced", () =>
    run(
      Effect.gen(function* () {
        const sql = yield* SqlClient
        const r = yield* Effect.exit(
          sql`INSERT INTO refresh_tokens (id, user_id, family_id, created_at, expires_at) VALUES ('x','nope','f','t','t')`,
        )
        expect(Exit.isFailure(r)).toBe(true)
      }),
    ))
})
