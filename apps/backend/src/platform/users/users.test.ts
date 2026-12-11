import { describe, expect, test } from "bun:test"
import { Effect, Option } from "effect"
import { TestClock } from "effect/testing"
import { runWith } from "../../test/run.ts"
import { normalizeEmail, toPublicUser, Users } from "./users.ts"

const run = runWith(Users.layer)

describe("Users", () => {
  test("normalizeEmail trims and lowercases", () => {
    expect(normalizeEmail("  Foo@Example.COM ")).toBe("foo@example.com")
  })

  test("create normalizes; duplicate in another case is EmailTaken", () =>
    run(
      Effect.gen(function* () {
        const users = yield* Users
        const u = yield* users.create({ email: " Foo@Example.COM ", passwordHash: "h" })
        expect(u.email).toBe("foo@example.com")
        expect(u.emailVerifiedAt).toBeNull()
        const dup = yield* Effect.flip(users.create({ email: "FOO@example.com", passwordHash: "h" }))
        expect(dup._tag).toBe("EmailTaken")
      }),
    ))

  test("findByEmail normalizes; findById works", () =>
    run(
      Effect.gen(function* () {
        const users = yield* Users
        const u = yield* users.create({ email: "foo@example.com", passwordHash: "h" })
        expect(Option.isSome(yield* users.findByEmail("foo@EXAMPLE.com"))).toBe(true)
        expect(Option.getOrThrow(yield* users.findById(u.id)).email).toBe("foo@example.com")
        expect(Option.isNone(yield* users.findById("nope"))).toBe(true)
      }),
    ))

  test("markVerified is idempotent and keeps the first timestamp", () =>
    run(
      Effect.gen(function* () {
        const users = yield* Users
        const u = yield* users.create({ email: "a@b.co", passwordHash: "h" })
        yield* users.markVerified(u.id)
        const first = Option.getOrThrow(yield* users.findById(u.id)).emailVerifiedAt
        expect(first).not.toBeNull()
        yield* TestClock.adjust("1 hour")
        yield* users.markVerified(u.id)
        expect(Option.getOrThrow(yield* users.findById(u.id)).emailVerifiedAt).toBe(first)
      }),
    ))

  test("setPassword replaces the hash", () =>
    run(
      Effect.gen(function* () {
        const users = yield* Users
        const u = yield* users.create({ email: "a@b.co", passwordHash: "old" })
        yield* users.setPassword(u.id, "new")
        expect(Option.getOrThrow(yield* users.findById(u.id)).passwordHash).toBe("new")
      }),
    ))

  test("toPublicUser exposes no hash and derives emailVerified", () => {
    const pub = toPublicUser({ id: "1", email: "a@b.co", passwordHash: "h", emailVerifiedAt: null, createdAt: "t" })
    expect(pub).toEqual({ id: "1", email: "a@b.co", emailVerified: false, createdAt: "t" })
    expect(toPublicUser({ id: "1", email: "a@b.co", passwordHash: "h", emailVerifiedAt: "t", createdAt: "t" }).emailVerified).toBe(true)
  })
})
