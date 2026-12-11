import { Context, Effect, Layer, Option } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { EmailTaken, type User } from "../auth/schema.ts"
import { nowIso } from "../time.ts"

export type UserRow = {
  readonly id: string
  readonly email: string
  readonly passwordHash: string
  readonly emailVerifiedAt: string | null
  readonly createdAt: string
}

/** Canonical form for storage and lookup: trimmed, lowercased. */
export const normalizeEmail = (raw: string): string => raw.trim().toLowerCase()

export const toPublicUser = (row: UserRow): User => ({
  id: row.id,
  email: row.email,
  emailVerified: row.emailVerifiedAt !== null,
  createdAt: row.createdAt,
})

type DbRow = { id: string; email: string; password_hash: string; email_verified_at: string | null; created_at: string }
const fromDb = (r: DbRow): UserRow => ({
  id: r.id,
  email: r.email,
  passwordHash: r.password_hash,
  emailVerifiedAt: r.email_verified_at,
  createdAt: r.created_at,
})

/** Suite-wide identity records. App-specific data lives in each app's own tables. */
export class Users extends Context.Service<
  Users,
  {
    readonly create: (input: { email: string; passwordHash: string }) => Effect.Effect<UserRow, EmailTaken>
    readonly findByEmail: (email: string) => Effect.Effect<Option.Option<UserRow>>
    readonly findById: (id: string) => Effect.Effect<Option.Option<UserRow>>
    readonly markVerified: (id: string) => Effect.Effect<void>
    readonly setPassword: (id: string, passwordHash: string) => Effect.Effect<void>
  }
>()("platform/Users") {
  static readonly layer = Layer.effect(
    Users,
    Effect.gen(function* () {
      const sql = yield* SqlClient

      const findOne = (rows: ReadonlyArray<DbRow>) => Option.map(Option.fromNullishOr(rows[0]), fromDb)

      return Users.of({
        create: (input) =>
          Effect.gen(function* () {
            const row: UserRow = {
              id: crypto.randomUUID(),
              email: normalizeEmail(input.email),
              passwordHash: input.passwordHash,
              emailVerifiedAt: null,
              createdAt: yield* nowIso,
            }
            yield* sql`INSERT INTO users (id, email, password_hash, email_verified_at, created_at)
              VALUES (${row.id}, ${row.email}, ${row.passwordHash}, NULL, ${row.createdAt})`
            return row
          }).pipe(
            Effect.catchTag("SqlError", (e) =>
              e.reason._tag === "UniqueViolation" ? Effect.fail(new EmailTaken({})) : Effect.die(e),
            ),
          ),
        findByEmail: (email) =>
          sql<DbRow>`SELECT * FROM users WHERE email = ${normalizeEmail(email)}`.pipe(Effect.map(findOne), Effect.orDie),
        findById: (id) => sql<DbRow>`SELECT * FROM users WHERE id = ${id}`.pipe(Effect.map(findOne), Effect.orDie),
        markVerified: (id) =>
          Effect.flatMap(nowIso, (now) =>
            sql`UPDATE users SET email_verified_at = ${now} WHERE id = ${id} AND email_verified_at IS NULL`,
          ).pipe(Effect.asVoid, Effect.orDie),
        setPassword: (id, passwordHash) =>
          sql`UPDATE users SET password_hash = ${passwordHash} WHERE id = ${id}`.pipe(Effect.asVoid, Effect.orDie),
      })
    }),
  )
}
