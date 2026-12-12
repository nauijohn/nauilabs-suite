import { describe, expect, test } from "bun:test"
import { Effect, Exit, Redacted } from "effect"
import { TestClock } from "effect/testing"
import { SignJWT } from "jose"
import { AccessTokens } from "../jwt.ts"

const SECRET = "x".repeat(32)

const runT = <A, E>(eff: Effect.Effect<A, E, AccessTokens>) =>
  Effect.runPromise(eff.pipe(Effect.provide(AccessTokens.layerTest(SECRET)), Effect.provide(TestClock.layer())))

const failed = (exit: Exit.Exit<unknown, unknown>) => Exit.isFailure(exit)

describe("AccessTokens", () => {
  test("sign then verify yields the user id", () =>
    runT(
      Effect.gen(function* () {
        const t = yield* AccessTokens
        const jwt = yield* t.sign("u1")
        expect(jwt.split(".")).toHaveLength(3)
        expect(yield* t.verify(jwt)).toEqual({ userId: "u1" })
      }),
    ))

  test("expires after 15 minutes", () =>
    runT(
      Effect.gen(function* () {
        const t = yield* AccessTokens
        const jwt = yield* t.sign("u1")
        yield* TestClock.adjust("15 minutes")
        expect(failed(yield* Effect.exit(t.verify(jwt)))).toBe(true)
      }),
    ))

  test("rejects a token signed with another secret", () =>
    runT(
      Effect.gen(function* () {
        const t = yield* AccessTokens
        const other = yield* AccessTokens.make(Redacted.make("y".repeat(32))).sign("u1")
        expect(failed(yield* Effect.exit(t.verify(other)))).toBe(true)
      }),
    ))

  test("rejects alg none and tampered payloads", () =>
    runT(
      Effect.gen(function* () {
        const t = yield* AccessTokens
        const jwt = yield* t.sign("u1")
        const [h, , s] = jwt.split(".")
        const evilPayload = Buffer.from(JSON.stringify({ sub: "admin", iss: "nauilabs", aud: "nauilabs-web", exp: 9999999999 })).toString("base64url")
        expect(failed(yield* Effect.exit(t.verify(`${h}.${evilPayload}.${s}`)))).toBe(true)
        const none = Buffer.from(JSON.stringify({ alg: "none", typ: "JWT" })).toString("base64url")
        expect(failed(yield* Effect.exit(t.verify(`${none}.${evilPayload}.`)))).toBe(true)
      }),
    ))

  test("rejects the wrong audience", () =>
    runT(
      Effect.gen(function* () {
        const t = yield* AccessTokens
        const now = Math.floor(Date.now() / 1000)
        const wrongAud = yield* Effect.promise(() =>
          new SignJWT({})
            .setProtectedHeader({ alg: "HS256" })
            .setSubject("u1")
            .setIssuer("nauilabs")
            .setAudience("other")
            .setIssuedAt(now)
            .setExpirationTime(now + 900)
            .sign(new TextEncoder().encode(SECRET)),
        )
        expect(failed(yield* Effect.exit(t.verify(wrongAud)))).toBe(true)
      }),
    ))
})
