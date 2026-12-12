import { Clock, Context, DateTime, Effect, Layer, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import * as SqlModel from "effect/sql/SqlModel"
import * as SqlSchema from "effect/sql/SqlSchema"
import { UserId } from "../../users/models/user.ts"
import { RefreshToken } from "../models/refresh-token.ts"
import { generateToken, hashToken } from "./crypto.ts"

export const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000
/** Two tabs refreshing at once replay the same token within moments; that's not theft. */
export const REUSE_GRACE_MS = 10_000

export type RotateResult =
  | { readonly _tag: "Rotated"; readonly userId: string; readonly token: string }
  | { readonly _tag: "Invalid" }
  | { readonly _tag: "ReuseWithinGrace" }
  | { readonly _tag: "ReuseDetected" }

/**
 * Opaque, rotating refresh tokens grouped into families (one per login).
 * Stored as SHA-256 only. Replaying a used token after the grace window is
 * treated as theft and revokes the whole family.
 */
export class RefreshTokens extends Context.Service<
  RefreshTokens,
  {
    readonly issue: (userId: string, familyId?: string) => Effect.Effect<string>
    readonly rotate: (token: string) => Effect.Effect<RotateResult>
    readonly revokeFamilyOf: (token: string) => Effect.Effect<void>
    readonly revokeAllForUser: (userId: string) => Effect.Effect<void>
  }
>()("platform/RefreshTokens") {
  static readonly layer = Layer.effect(
    RefreshTokens,
    Effect.gen(function* () {
      const sql = yield* SqlClient
      const repo = yield* SqlModel.makeRepository(RefreshToken, {
        tableName: "refresh_tokens",
        spanPrefix: "RefreshTokens",
        idColumn: "id",
      })
      const findById = SqlSchema.findOneOption({
        Request: Schema.String,
        Result: RefreshToken,
        execute: (id) => sql`SELECT * FROM refresh_tokens WHERE id = ${id}`,
      })
      const nowIso = Effect.map(Clock.currentTimeMillis, (ms) => new Date(ms).toISOString())

      const issue = Effect.fn("RefreshTokens.issue")(function* (userId: string, familyId?: string) {
        const now = yield* Clock.currentTimeMillis
        const token = generateToken()
        const row = yield* RefreshToken.insert.makeEffect({
          id: hashToken(token),
          userId: UserId.make(userId),
          familyId: familyId ?? crypto.randomUUID(),
          expiresAt: DateTime.makeUnsafe(now + REFRESH_TTL_MS),
          usedAt: null,
          revokedAt: null,
        })
        yield* repo.insertVoid(row)
        return token
      }, Effect.orDie)

      const revokeFamily = (familyId: string) =>
        Effect.flatMap(nowIso, (now) =>
          sql`UPDATE refresh_tokens SET revoked_at = ${now} WHERE family_id = ${familyId} AND revoked_at IS NULL`,
        )

      const rotate = Effect.fn("RefreshTokens.rotate")(function* (token: string) {
        return yield* sql.withTransaction(
          Effect.gen(function* () {
            const now = yield* Clock.currentTimeMillis
            const nowStr = new Date(now).toISOString()
            const id = hashToken(token)
            // Atomic consume: only one request can flip used_at on a live token.
            const consumed = yield* sql<{ userId: string; familyId: string }>`
              UPDATE refresh_tokens SET used_at = ${nowStr}
              WHERE id = ${id} AND used_at IS NULL AND revoked_at IS NULL AND expires_at > ${nowStr}
              RETURNING user_id, family_id`
            const hit = consumed[0]
            if (hit) {
              const next = yield* issue(hit.userId, hit.familyId)
              return { _tag: "Rotated", userId: hit.userId, token: next } as const
            }
            const existing = yield* findById(id)
            if (existing._tag === "None") return { _tag: "Invalid" } as const
            const { usedAt, revokedAt, familyId } = existing.value
            if (usedAt === null || revokedAt !== null) return { _tag: "Invalid" } as const
            if (now - DateTime.toEpochMillis(usedAt) <= REUSE_GRACE_MS) return { _tag: "ReuseWithinGrace" } as const
            yield* revokeFamily(familyId)
            return { _tag: "ReuseDetected" } as const
          }),
        )
      }, Effect.orDie)

      return RefreshTokens.of({
        issue,
        rotate,
        revokeFamilyOf: (token) =>
          Effect.gen(function* () {
            const existing = yield* findById(hashToken(token))
            if (existing._tag === "Some") yield* revokeFamily(existing.value.familyId)
          }).pipe(Effect.orDie),
        revokeAllForUser: (userId) =>
          Effect.flatMap(nowIso, (now) =>
            sql`UPDATE refresh_tokens SET revoked_at = ${now} WHERE user_id = ${userId} AND revoked_at IS NULL`,
          ).pipe(Effect.asVoid, Effect.orDie),
      })
    }),
  )
}
