import { Clock, Context, Effect, Layer, Option } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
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
      const iso = (ms: number) => new Date(ms).toISOString()

      const issue = (userId: string, familyId: string = crypto.randomUUID()) =>
        Effect.gen(function* () {
          const now = yield* Clock.currentTimeMillis
          const token = generateToken()
          yield* sql`INSERT INTO refresh_tokens (id, user_id, family_id, created_at, expires_at)
            VALUES (${hashToken(token)}, ${userId}, ${familyId}, ${iso(now)}, ${iso(now + REFRESH_TTL_MS)})`
          return token
        }).pipe(Effect.orDie)

      const revokeFamily = (familyId: string) =>
        Effect.flatMap(Clock.currentTimeMillis, (now) =>
          sql`UPDATE refresh_tokens SET revoked_at = ${iso(now)} WHERE family_id = ${familyId} AND revoked_at IS NULL`,
        )

      const rotate = (token: string) =>
        sql.withTransaction(
          Effect.gen(function* () {
            const now = yield* Clock.currentTimeMillis
            const id = hashToken(token)
            const consumed = yield* sql<{ user_id: string; family_id: string }>`
              UPDATE refresh_tokens SET used_at = ${iso(now)}
              WHERE id = ${id} AND used_at IS NULL AND revoked_at IS NULL AND expires_at > ${iso(now)}
              RETURNING user_id, family_id`
            const hit = consumed[0]
            if (hit) {
              const next = yield* issue(hit.user_id, hit.family_id)
              return { _tag: "Rotated", userId: hit.user_id, token: next } as const
            }
            const existing = Option.fromNullishOr(
              (yield* sql<{ family_id: string; used_at: string | null; revoked_at: string | null }>`
                SELECT family_id, used_at, revoked_at FROM refresh_tokens WHERE id = ${id}`)[0],
            )
            if (Option.isNone(existing) || existing.value.used_at === null || existing.value.revoked_at !== null) {
              return { _tag: "Invalid" } as const
            }
            if (now - Date.parse(existing.value.used_at) <= REUSE_GRACE_MS) {
              return { _tag: "ReuseWithinGrace" } as const
            }
            yield* revokeFamily(existing.value.family_id)
            return { _tag: "ReuseDetected" } as const
          }),
        ).pipe(Effect.orDie)

      return RefreshTokens.of({
        issue,
        rotate,
        revokeFamilyOf: (token) =>
          Effect.gen(function* () {
            const rows = yield* sql<{ family_id: string }>`SELECT family_id FROM refresh_tokens WHERE id = ${hashToken(token)}`
            if (rows[0]) yield* revokeFamily(rows[0].family_id)
          }).pipe(Effect.orDie),
        revokeAllForUser: (userId) =>
          Effect.flatMap(Clock.currentTimeMillis, (now) =>
            sql`UPDATE refresh_tokens SET revoked_at = ${iso(now)} WHERE user_id = ${userId} AND revoked_at IS NULL`,
          ).pipe(Effect.asVoid, Effect.orDie),
      })
    }),
  )
}
