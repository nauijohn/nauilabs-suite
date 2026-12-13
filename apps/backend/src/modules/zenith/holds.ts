import { Clock, Effect } from "effect"
import type { SqlClient } from "effect/sql/SqlClient"

/** How long checkout keeps the nights for someone who hasn't paid yet. */
export const HOLD_MINUTES = 15

/**
 * Lets go of nights whose hold ran out: the bookings become `expired` and
 * their nights are free again. There is no background job; every read or
 * write that depends on availability calls this first, so a stale hold is
 * never seen. Both statements test the same instant, inside one transaction.
 */
export const releaseExpiredHolds = (sql: SqlClient): Effect.Effect<void> =>
  Effect.gen(function* () {
    const now = new Date(yield* Clock.currentTimeMillis).toISOString()
    yield* sql.withTransaction(
      Effect.gen(function* () {
        yield* sql`DELETE FROM booked_nights WHERE booking_id IN
                     (SELECT id FROM bookings WHERE status = 'pending' AND hold_expires_at <= ${now})`
        yield* sql`UPDATE bookings SET status = 'expired', hold_expires_at = NULL
                   WHERE status = 'pending' AND hold_expires_at <= ${now}`
      }),
    )
  }).pipe(Effect.orDie)
