import { Effect } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { CATALOGUE } from "./catalogue.ts"

/**
 * Migrations for Zenith's own database (see modules/zenith/db.ts), keyed
 * `<id>_<name>` and run in id order. Same portable-SQL rules as the other
 * sets: app-generated ids, ISO-8601 UTC TEXT timestamps, `YYYY-MM-DD` TEXT
 * dates, money as integer cents. `user_id`s are platform `users.id` values:
 * that table lives in another database, so nothing here can reference it.
 */
export const zenithMigrations: Record<string, Effect.Effect<void, unknown, SqlClient>> = {
  "0001_zenith_core": Effect.gen(function* () {
    const sql = yield* SqlClient
    yield* sql`CREATE TABLE stays (
      id TEXT PRIMARY KEY,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('cabin', 'dome', 'tent', 'observatory')),
      terrain TEXT NOT NULL CHECK (terrain IN ('alpine', 'desert', 'forest', 'coast', 'plains')),
      region TEXT NOT NULL,
      country TEXT NOT NULL,
      summary TEXT NOT NULL,
      description TEXT NOT NULL,
      bortle INTEGER NOT NULL CHECK (bortle BETWEEN 1 AND 9),
      max_guests INTEGER NOT NULL CHECK (max_guests > 0),
      bedrooms INTEGER NOT NULL,
      beds INTEGER NOT NULL,
      amenities TEXT NOT NULL,
      nightly_cents INTEGER NOT NULL CHECK (nightly_cents > 0),
      cleaning_cents INTEGER NOT NULL CHECK (cleaning_cents >= 0),
      currency TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      position INTEGER NOT NULL
    )`
    // The prices are copied onto the booking, so changing a stay's rate never rewrites history.
    yield* sql`CREATE TABLE bookings (
      id TEXT PRIMARY KEY,
      reference TEXT NOT NULL UNIQUE,
      stay_id TEXT NOT NULL REFERENCES stays(id),
      user_id TEXT NOT NULL,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      nights INTEGER NOT NULL CHECK (nights > 0),
      guests INTEGER NOT NULL CHECK (guests > 0),
      nightly_cents INTEGER NOT NULL,
      cleaning_cents INTEGER NOT NULL,
      total_cents INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'cancelled', 'expired')),
      hold_expires_at TEXT NULL,
      refunded_cents INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      cancelled_at TEXT NULL,
      CHECK (check_out > check_in),
      CHECK ((status = 'pending') = (hold_expires_at IS NOT NULL))
    )`
    yield* sql`CREATE INDEX bookings_user_idx ON bookings (user_id, created_at)`
    yield* sql`CREATE INDEX bookings_hold_idx ON bookings (hold_expires_at) WHERE status = 'pending'`
    // One row per night a booking owns. The unique key is what makes a double booking impossible.
    // (UNIQUE rather than PRIMARY KEY: the SQLite driver reports only the former as a UniqueViolation.)
    yield* sql`CREATE TABLE booked_nights (
      stay_id TEXT NOT NULL REFERENCES stays(id),
      night TEXT NOT NULL,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      UNIQUE (stay_id, night)
    )`
    yield* sql`CREATE INDEX booked_nights_booking_idx ON booked_nights (booking_id)`
    // One row per attempt to pay, declined ones included. Never the card number.
    yield* sql`CREATE TABLE payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id),
      provider TEXT NOT NULL,
      provider_ref TEXT NULL,
      amount_cents INTEGER NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('succeeded', 'declined')),
      decline_reason TEXT NULL,
      brand TEXT NOT NULL,
      last4 TEXT NOT NULL,
      refunded_cents INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )`
    yield* sql`CREATE INDEX payments_booking_idx ON payments (booking_id, created_at)`
    yield* sql`CREATE UNIQUE INDEX payments_one_success_idx ON payments (booking_id) WHERE status = 'succeeded'`
  }),
  "0002_zenith_catalogue": Effect.gen(function* () {
    const sql = yield* SqlClient
    for (const [position, stay] of CATALOGUE.entries()) {
      yield* sql`INSERT INTO stays ${sql.insert({
        ...stay,
        id: `stay-${stay.slug}`,
        amenities: JSON.stringify(stay.amenities),
        currency: "AUD",
        position,
      })}`
    }
  }),
}
