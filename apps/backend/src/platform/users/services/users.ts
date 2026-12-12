import { Context, DateTime, Effect, Layer, Option, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import * as SqlModel from "effect/sql/SqlModel"
import * as SqlSchema from "effect/sql/SqlSchema"
import { EmailTaken } from "../../auth/contracts/errors.ts"
import { User, UserId } from "../models/user.ts"

/** Canonical form for storage and lookup: trimmed, lowercased. */
export const normalizeEmail = (raw: string): string => raw.trim().toLowerCase()

/** Suite-wide identity records. App-specific data lives in each app's own tables. */
export class Users extends Context.Service<
  Users,
  {
    readonly create: (input: { email: string; passwordHash: string }) => Effect.Effect<User, EmailTaken>
    readonly findByEmail: (email: string) => Effect.Effect<Option.Option<User>>
    readonly findById: (id: string) => Effect.Effect<Option.Option<User>>
    readonly markVerified: (id: string) => Effect.Effect<void>
    readonly setPassword: (id: string, passwordHash: string) => Effect.Effect<void>
  }
>()("platform/Users") {
  static readonly layer = Layer.effect(
    Users,
    Effect.gen(function* () {
      const sql = yield* SqlClient
      const repo = yield* SqlModel.makeRepository(User, { tableName: "users", spanPrefix: "Users", idColumn: "id" })

      const findByEmail = SqlSchema.findOneOption({
        Request: Schema.String,
        Result: User,
        execute: (email) => sql`SELECT * FROM users WHERE email = ${email}`,
      })

      return Users.of({
        create: Effect.fn("Users.create")(function* (input) {
          const user = yield* User.insert.makeEffect({
            email: normalizeEmail(input.email),
            passwordHash: input.passwordHash,
            emailVerifiedAt: null,
          })
          return yield* repo.insert(user)
        }, (effect) =>
          effect.pipe(
            Effect.catchTag("SqlError", (e) =>
              e.reason._tag === "UniqueViolation" ? Effect.fail(new EmailTaken({})) : Effect.die(e),
            ),
            Effect.catch((e) => (e instanceof EmailTaken ? Effect.fail(e) : Effect.die(e))),
          )),
        findByEmail: (email) => findByEmail(normalizeEmail(email)).pipe(Effect.orDie),
        findById: (id) =>
          repo.findById(UserId.make(id)).pipe(
            Effect.map(Option.some),
            Effect.catchTag("NoSuchElementError", () => Effect.succeedNone),
            Effect.orDie,
          ),
        markVerified: (id) =>
          Effect.flatMap(DateTime.now, (now) =>
            sql`UPDATE users SET email_verified_at = ${DateTime.formatIso(now)}
                WHERE id = ${id} AND email_verified_at IS NULL`,
          ).pipe(Effect.asVoid, Effect.orDie),
        setPassword: (id, passwordHash) =>
          sql`UPDATE users SET password_hash = ${passwordHash} WHERE id = ${id}`.pipe(Effect.asVoid, Effect.orDie),
      })
    }),
  )
}
