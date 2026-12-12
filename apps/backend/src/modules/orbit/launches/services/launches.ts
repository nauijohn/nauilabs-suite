import { Context, DateTime, Effect, Layer, Option, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import type { Fragment } from "effect/sql/Statement"
import { withOrbitSql } from "../../db.ts"
import { NotYourLaunch, LaunchNotFound } from "../contracts/errors.ts"
import type { FieldWindow, NewLaunch } from "../contracts/requests.ts"
import type { Launch } from "../contracts/responses.ts"
import { LaunchRow } from "../models/launch.ts"

/** Days each Field window reaches back; `all` has no cutoff. */
const WINDOW_DAYS: Record<Exclude<FieldWindow, "all">, number> = { "7d": 7, "30d": 30, "365d": 365 }

/** One launch as the query returns it, before it is shaped into the API's `Launch`. */
const LaunchQueryRow = Schema.Struct({
  id: Schema.String,
  planetId: Schema.String,
  content: Schema.String,
  createdAt: Schema.String,
  planetHandle: Schema.String,
  planetDisplayName: Schema.String,
  resonances: Schema.Number,
  resonatedByMe: Schema.Number,
})
const decodeRows = Schema.decodeUnknownEffect(Schema.Array(LaunchQueryRow))

const toLaunch = (row: typeof LaunchQueryRow.Type): Launch => ({
  id: row.id,
  planetId: row.planetId,
  content: row.content,
  createdAt: row.createdAt,
  resonances: row.resonances,
  resonatedByMe: row.resonatedByMe === 1,
  planet: { handle: row.planetHandle, displayName: row.planetDisplayName },
})

/**
 * Orbit launches, stored in the Orbit database. Handlers check that the caller
 * has a planet (Planets.require) before any write reaches here.
 */
export class Launches extends Context.Service<
  Launches,
  {
    /** Top-level, non-deleted launches inside the window, in `rankFeed` order. */
    readonly field: (window: FieldWindow, viewer: Option.Option<string>) => Effect.Effect<ReadonlyArray<Launch>>
    readonly findById: (id: string, viewer: Option.Option<string>) => Effect.Effect<Option.Option<Launch>>
    readonly create: (planetId: string, input: NewLaunch) => Effect.Effect<Launch>
    /** Resonate; doing it twice is a no-op. None if the launch is missing or deleted. */
    readonly resonate: (id: string, userId: string) => Effect.Effect<Option.Option<Launch>>
    /** Take a resonance back; a no-op if there wasn't one. None if the launch is missing or deleted. */
    readonly unresonate: (id: string, userId: string) => Effect.Effect<Option.Option<Launch>>
    /** Soft-delete; only the author may. */
    readonly remove: (id: string, userId: string) => Effect.Effect<void, LaunchNotFound | NotYourLaunch>
  }
>()("orbit/Launches") {
  static readonly layer = withOrbitSql(
    Layer.effect(
      Launches,
      Effect.gen(function* () {
        const sql = yield* SqlClient

        const select = (viewer: Option.Option<string>, where: Fragment) =>
          sql`
            SELECT p.id, p.planet_id, p.content, p.created_at,
              pr.handle AS planet_handle, pr.display_name AS planet_display_name,
              (SELECT COUNT(*) FROM resonances l WHERE l.launch_id = p.id) AS resonances,
              EXISTS (SELECT 1 FROM resonances l WHERE l.launch_id = p.id AND l.planet_id = ${Option.getOrElse(viewer, () => "")}) AS resonated_by_me
            FROM launches p
            JOIN planets pr ON pr.user_id = p.planet_id
            WHERE p.deleted_at IS NULL AND ${where}
            ORDER BY p.created_at ASC`.pipe(
            Effect.flatMap(decodeRows),
            Effect.map((rows) => rows.map(toLaunch)),
            Effect.orDie,
          )

        const findById = (id: string, viewer: Option.Option<string>) =>
          select(viewer, sql`p.id = ${id}`).pipe(Effect.map((rows) => Option.fromNullishOr(rows[0])))

        /** True if the launch exists and isn't deleted. */
        const live = (id: string) =>
          sql<{ planetId: string }>`SELECT planet_id FROM launches WHERE id = ${id} AND deleted_at IS NULL`.pipe(
            Effect.map((rows) => Option.fromNullishOr(rows[0])),
            Effect.orDie,
          )

        const now = Effect.map(DateTime.now, DateTime.formatIso)

        return Launches.of({
          field: Effect.fn("Launches.field")(function* (window, viewer) {
            const cutoff =
              window === "all"
                ? null
                : DateTime.formatIso(DateTime.subtract(yield* DateTime.now, { days: WINDOW_DAYS[window] }))
            const where =
              cutoff === null ? sql`p.parent_id IS NULL` : sql`p.parent_id IS NULL AND p.created_at >= ${cutoff}`
            return rankFeed(yield* select(viewer, where))
          }),
          findById,
          create: Effect.fn("Launches.create")(function* (planetId, input) {
            const row = yield* LaunchRow.insert
              .makeEffect({ planetId, content: input.content, parentId: null, rootId: null, driftedFromId: null, deletedAt: null })
              .pipe(Effect.orDie)
            const encoded = yield* Schema.encodeEffect(LaunchRow.insert)(row).pipe(Effect.orDie)
            yield* sql`INSERT INTO launches ${sql.insert(encoded)}`.pipe(Effect.orDie)
            return Option.getOrThrow(yield* findById(row.id, Option.some(planetId)))
          }),
          resonate: Effect.fn("Launches.resonate")(function* (id, userId) {
            if (Option.isNone(yield* live(id))) return Option.none()
            const at = yield* now
            yield* sql`INSERT INTO resonances (launch_id, planet_id, created_at) VALUES (${id}, ${userId}, ${at})
                       ON CONFLICT (launch_id, planet_id) DO NOTHING`.pipe(Effect.orDie)
            return yield* findById(id, Option.some(userId))
          }),
          unresonate: Effect.fn("Launches.unresonate")(function* (id, userId) {
            if (Option.isNone(yield* live(id))) return Option.none()
            yield* sql`DELETE FROM resonances WHERE launch_id = ${id} AND planet_id = ${userId}`.pipe(Effect.orDie)
            return yield* findById(id, Option.some(userId))
          }),
          remove: Effect.fn("Launches.remove")(function* (id, userId) {
            const found = yield* live(id)
            if (Option.isNone(found)) return yield* new LaunchNotFound({ id })
            if (found.value.planetId !== userId) return yield* new NotYourLaunch({ id })
            const at = yield* now
            yield* sql`UPDATE launches SET deleted_at = ${at} WHERE id = ${id}`.pipe(Effect.orDie)
          }),
        })
      }),
    ),
  )
}

/**
 * Decides the order launches appear in the feed.
 *
 * TODO(you): choose the feed ranking. Options:
 *   - chronological (newest first): predictable, what most "following" feeds do
 *   - engagement-weighted (resonances decayed by age, à la HN): surfaces good launches,
 *     but older popular launches can crowd out new ones
 * Must not mutate `launches` (return a new array). They arrive oldest first.
 */
export const rankFeed = (launches: ReadonlyArray<Launch>): ReadonlyArray<Launch> => {
  return launches
}
