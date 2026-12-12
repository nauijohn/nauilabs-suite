import { describe, expect, test } from "bun:test"
import { Effect, Redacted } from "effect"
import { generateToken, hashToken } from "../crypto.ts"
import { Password } from "../password.ts"

const run = <A>(eff: Effect.Effect<A, never, Password>) => Effect.runPromise(Effect.provide(eff, Password.layerTest))

describe("crypto", () => {
  test("generateToken is 32 random bytes, base64url", () => {
    const a = generateToken()
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(generateToken()).not.toBe(a)
  })

  test("hashToken is sha256 hex", () => {
    expect(hashToken("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
  })
})

describe("Password", () => {
  test("hash then verify round-trips; wrong password and dummy are false", () =>
    run(
      Effect.gen(function* () {
        const pw = yield* Password
        const hash = yield* pw.hash(Redacted.make("correct horse"))
        expect(yield* pw.verify(Redacted.make("correct horse"), hash)).toBe(true)
        expect(yield* pw.verify(Redacted.make("wrong horse"), hash)).toBe(false)
        expect(yield* pw.verifyDummy(Redacted.make("anything"))).toBe(false)
      }),
    ))
})
