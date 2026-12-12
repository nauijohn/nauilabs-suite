import { describe, expect, test } from "bun:test"
import { Effect, Layer } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { TestClock } from "effect/testing"
import { runWith } from "../../../../test/run.ts"
import { Users } from "../../../users/services/users.ts"
import { hashToken } from "../crypto.ts"
import { RefreshTokens } from "../refresh-tokens.ts"

const run = runWith(Layer.mergeAll(Users.layer, RefreshTokens.layer))

const newUser = Effect.gen(function* () {
  const users = yield* Users
  return (yield* users.create({ email: `${crypto.randomUUID()}@x.co`, passwordHash: "h" })).id
})

describe("RefreshTokens", () => {
  test("rotate issues a new token; the successor rotates too", () =>
    run(
      Effect.gen(function* () {
        const rt = yield* RefreshTokens
        const userId = yield* newUser
        const t1 = yield* rt.issue(userId)
        const r1 = yield* rt.rotate(t1)
        expect(r1._tag).toBe("Rotated")
        if (r1._tag !== "Rotated") return
        expect(r1.userId).toBe(userId)
        expect(r1.token).not.toBe(t1)
        expect((yield* rt.rotate(r1.token))._tag).toBe("Rotated")
      }),
    ))

  test("garbage is Invalid", () =>
    run(Effect.gen(function* () {
      expect((yield* (yield* RefreshTokens).rotate("garbage"))._tag).toBe("Invalid")
    })))

  test("replay within 10s grace is ReuseWithinGrace and keeps the family", () =>
    run(
      Effect.gen(function* () {
        const rt = yield* RefreshTokens
        const t1 = yield* rt.issue(yield* newUser)
        const r1 = yield* rt.rotate(t1)
        if (r1._tag !== "Rotated") throw new Error("expected Rotated")
        yield* TestClock.adjust("5 seconds")
        expect((yield* rt.rotate(t1))._tag).toBe("ReuseWithinGrace")
        expect((yield* rt.rotate(r1.token))._tag).toBe("Rotated")
      }),
    ))

  test("replay after grace is ReuseDetected and revokes the family", () =>
    run(
      Effect.gen(function* () {
        const rt = yield* RefreshTokens
        const t1 = yield* rt.issue(yield* newUser)
        const r1 = yield* rt.rotate(t1)
        if (r1._tag !== "Rotated") throw new Error("expected Rotated")
        yield* TestClock.adjust("11 seconds")
        expect((yield* rt.rotate(t1))._tag).toBe("ReuseDetected")
        expect((yield* rt.rotate(r1.token))._tag).toBe("Invalid")
      }),
    ))

  test("expires after 30 days", () =>
    run(
      Effect.gen(function* () {
        const rt = yield* RefreshTokens
        const t1 = yield* rt.issue(yield* newUser)
        yield* TestClock.adjust("30 days")
        expect((yield* rt.rotate(t1))._tag).toBe("Invalid")
      }),
    ))

  test("revokeFamilyOf only kills that family", () =>
    run(
      Effect.gen(function* () {
        const rt = yield* RefreshTokens
        const userId = yield* newUser
        const a = yield* rt.issue(userId)
        const b = yield* rt.issue(userId)
        yield* rt.revokeFamilyOf(a)
        expect((yield* rt.rotate(a))._tag).toBe("Invalid")
        expect((yield* rt.rotate(b))._tag).toBe("Rotated")
      }),
    ))

  test("revokeAllForUser kills every family", () =>
    run(
      Effect.gen(function* () {
        const rt = yield* RefreshTokens
        const userId = yield* newUser
        const a = yield* rt.issue(userId)
        const b = yield* rt.issue(userId)
        yield* rt.revokeAllForUser(userId)
        expect((yield* rt.rotate(a))._tag).toBe("Invalid")
        expect((yield* rt.rotate(b))._tag).toBe("Invalid")
      }),
    ))

  test("stores only the hash", () =>
    run(
      Effect.gen(function* () {
        const rt = yield* RefreshTokens
        const t = yield* rt.issue(yield* newUser)
        const sql = yield* SqlClient
        const rows = yield* sql<{ id: string }>`SELECT id FROM refresh_tokens`
        expect(rows.map((r) => r.id)).toEqual([hashToken(t)])
      }),
    ))
})
