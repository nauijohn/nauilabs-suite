import { Effect } from "effect"
import { SqlClient } from "effect/sql/SqlClient"

/**
 * Migrations for Orbit's own database (see modules/orbit/db.ts), keyed
 * `<id>_<name>` and run in id order. Same portable-SQL rules as the platform
 * set: app-generated UUIDs, ISO-8601 UTC TEXT timestamps, nullable timestamps
 * instead of booleans. `user_id`s are platform `users.id` values: that table
 * lives in the other database, so nothing here can reference it.
 */
export const orbitMigrations: Record<string, Effect.Effect<void, unknown, SqlClient>> = {
  "0001_orbit_core": Effect.gen(function* () {
    const sql = yield* SqlClient
    // A Planet. One per platform user who has started using Orbit.
    yield* sql`CREATE TABLE profiles (
      user_id TEXT PRIMARY KEY,
      handle TEXT NOT NULL UNIQUE,
      display_name TEXT NOT NULL,
      bio TEXT NULL,
      created_at TEXT NOT NULL,
      deleted_at TEXT NULL
    )`
    // Launches, plus echoes/ripples (parent_id) and drifts (branched_from_id).
    yield* sql`CREATE TABLE posts (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL REFERENCES profiles(user_id),
      content TEXT NOT NULL,
      parent_id TEXT NULL REFERENCES posts(id),
      root_id TEXT NULL REFERENCES posts(id),
      branched_from_id TEXT NULL REFERENCES posts(id),
      created_at TEXT NOT NULL,
      deleted_at TEXT NULL,
      CHECK (parent_id IS NULL OR branched_from_id IS NULL),
      CHECK ((parent_id IS NULL) = (root_id IS NULL))
    )`
    yield* sql`CREATE INDEX posts_author_idx ON posts (author_id, created_at)`
    yield* sql`CREATE INDEX posts_field_idx ON posts (created_at) WHERE parent_id IS NULL`
    yield* sql`CREATE INDEX posts_root_idx ON posts (root_id, created_at)`
    yield* sql`CREATE INDEX posts_parent_idx ON posts (parent_id)`
    yield* sql`CREATE INDEX posts_branched_from_idx ON posts (branched_from_id)`
    // Resonances: one per person per post.
    yield* sql`CREATE TABLE likes (
      post_id TEXT NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (post_id, user_id)
    )`
    yield* sql`CREATE INDEX likes_user_idx ON likes (user_id, created_at)`
    // Satellites: follower orbits followee. A Binary is both directions.
    yield* sql`CREATE TABLE follows (
      follower_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
      followee_id TEXT NOT NULL REFERENCES profiles(user_id) ON DELETE CASCADE,
      created_at TEXT NOT NULL,
      PRIMARY KEY (follower_id, followee_id),
      CHECK (follower_id <> followee_id)
    )`
    yield* sql`CREATE INDEX follows_followee_idx ON follows (followee_id, created_at)`
  }),
  /**
   * Orbit's own words, from the database to the screen (terminology.md):
   * profiles -> planets, posts -> launches, likes -> resonances,
   * follows -> orbits (a satellite orbits a planet). Renamed in place, so
   * existing rows stay; SQLite rewrites the foreign keys, CHECKs and index
   * definitions that point at renamed tables and columns. Indexes are
   * recreated only to carry the new names.
   */
  "0002_orbit_terms": Effect.gen(function* () {
    const sql = yield* SqlClient
    for (const index of [
      "posts_author_idx",
      "posts_field_idx",
      "posts_root_idx",
      "posts_parent_idx",
      "posts_branched_from_idx",
      "likes_user_idx",
      "follows_followee_idx",
    ]) {
      yield* sql`DROP INDEX ${sql(index)}`
    }

    yield* sql`ALTER TABLE profiles RENAME TO planets`

    yield* sql`ALTER TABLE posts RENAME TO launches`
    yield* sql`ALTER TABLE launches RENAME COLUMN author_id TO planet_id`
    yield* sql`ALTER TABLE launches RENAME COLUMN branched_from_id TO drifted_from_id`

    yield* sql`ALTER TABLE likes RENAME TO resonances`
    yield* sql`ALTER TABLE resonances RENAME COLUMN post_id TO launch_id`
    yield* sql`ALTER TABLE resonances RENAME COLUMN user_id TO planet_id`

    yield* sql`ALTER TABLE follows RENAME TO orbits`
    yield* sql`ALTER TABLE orbits RENAME COLUMN follower_id TO satellite_id`
    yield* sql`ALTER TABLE orbits RENAME COLUMN followee_id TO planet_id`

    yield* sql`CREATE INDEX launches_planet_idx ON launches (planet_id, created_at)`
    yield* sql`CREATE INDEX launches_field_idx ON launches (created_at) WHERE parent_id IS NULL`
    yield* sql`CREATE INDEX launches_root_idx ON launches (root_id, created_at)`
    yield* sql`CREATE INDEX launches_parent_idx ON launches (parent_id)`
    yield* sql`CREATE INDEX launches_drifted_from_idx ON launches (drifted_from_id)`
    yield* sql`CREATE INDEX resonances_planet_idx ON resonances (planet_id, created_at)`
    yield* sql`CREATE INDEX orbits_planet_idx ON orbits (planet_id, created_at)`
  }),
}
