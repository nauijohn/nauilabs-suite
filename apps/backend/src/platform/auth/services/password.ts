import { Context, Effect, Layer, Redacted } from "effect"

type HashOptions = Parameters<typeof Bun.password.hash>[1]

/** Password hashing. Wraps Bun.password so tests can use a cheap algorithm. */
export class Password extends Context.Service<
  Password,
  {
    readonly hash: (plain: Redacted.Redacted<string>) => Effect.Effect<string>
    readonly verify: (plain: Redacted.Redacted<string>, hash: string) => Effect.Effect<boolean>
    /**
     * Burns the same time as a real verify, then returns false. Used when the
     * email is unknown so response timing doesn't reveal which accounts exist.
     */
    readonly verifyDummy: (plain: Redacted.Redacted<string>) => Effect.Effect<false>
  }
>()("platform/Password") {
  static readonly make = (options?: HashOptions) =>
    Layer.effect(
      Password,
      Effect.gen(function* () {
        const dummyHash = yield* Effect.promise(() => Bun.password.hash("dummy-password-for-timing", options))
        const verify = (plain: Redacted.Redacted<string>, hash: string) =>
          Effect.promise(() => Bun.password.verify(Redacted.value(plain), hash)).pipe(
            // A malformed stored hash is treated as a mismatch, never a crash.
            Effect.catchCause(() => Effect.succeed(false)),
          )
        return Password.of({
          hash: (plain) => Effect.promise(() => Bun.password.hash(Redacted.value(plain), options)),
          verify,
          verifyDummy: (plain) => Effect.as(verify(plain, dummyHash), false as const),
        })
      }),
    )

  /** argon2id (Bun's default). */
  static readonly layer = Password.make()
  /** bcrypt cost 4: fast, for tests only. */
  static readonly layerTest = Password.make({ algorithm: "bcrypt", cost: 4 })
}
