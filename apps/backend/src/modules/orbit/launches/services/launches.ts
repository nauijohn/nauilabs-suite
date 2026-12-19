import { Context, DateTime, Effect, Layer, Option, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import type { Fragment } from "effect/sql/Statement"
import { withOrbitSql } from "../../db.ts"
import { EchoTargetInvalid, LaunchNotFound, NotYourLaunch } from "../contracts/errors.ts"
import type { FeedSort, FieldWindow, NewLaunch } from "../contracts/requests.ts"
import type { Launch } from "../contracts/responses.ts"
import { LaunchRow } from "../models/launch.ts"

/** How many echoes a launch previews in the Field. */
export const TOP_ECHOES = 2
/** How many planets who echoed a launch it names, for the faces by its echo count. */
export const ECHOERS_SHOWN = 3

const EchoerRow = Schema.Struct({
  parentId: Schema.String,
  handle: Schema.String,
  displayName: Schema.String,
  total: Schema.Number,
})
const decodeEchoers = Schema.decodeUnknownEffect(Schema.Array(EchoerRow))

/** Days each Field window reaches back; `all` has no cutoff. */
const WINDOW_DAYS: Record<Exclude<FieldWindow, "all">, number> = { "7d": 7, "30d": 30, "365d": 365 }

/** One launch as the query returns it, before it is shaped into the API's `Launch`. */
const LaunchQueryRow = Schema.Struct({
  id: Schema.String,
  planetId: Schema.String,
  parentId: Schema.NullOr(Schema.String),
  content: Schema.String,
  createdAt: Schema.String,
  echoes: Schema.Number,
  planetHandle: Schema.String,
  planetDisplayName: Schema.String,
  resonances: Schema.Number,
  resonatedByMe: Schema.Number,
})
const decodeRows = Schema.decodeUnknownEffect(Schema.Array(LaunchQueryRow))

const toLaunch = (row: typeof LaunchQueryRow.Type): Launch => ({
  id: row.id,
  planetId: row.planetId,
  parentId: row.parentId,
  content: row.content,
  createdAt: row.createdAt,
  echoes: row.echoes,
  resonances: row.resonances,
  resonatedByMe: row.resonatedByMe === 1,
  planet: { handle: row.planetHandle, displayName: row.planetDisplayName },
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
})

/**
 * Orbit launches, stored in the Orbit database. Handlers check that the caller
 * has a planet (Planets.require) before any write reaches here.
 */
/** How many launches a profile shows: the newest. Older ones wait for paging. */
export const PROFILE_LAUNCHES = 50

export class Launches extends Context.Service<
  Launches,
  {
    /** Top-level, non-deleted launches inside the window, in `rankFeed` order. */
    readonly field: (
      window: FieldWindow,
      viewer: Option.Option<string>,
      sort?: FeedSort,
    ) => Effect.Effect<ReadonlyArray<Launch>>
    readonly findById: (id: string, viewer: Option.Option<string>) => Effect.Effect<Option.Option<Launch>>
    readonly create: (planetId: string, input: NewLaunch) => Effect.Effect<Launch>
    /** Resonate; doing it twice is a no-op. None if the launch is missing or deleted. */
    readonly resonate: (id: string, userId: string) => Effect.Effect<Option.Option<Launch>>
    /** Take a resonance back; a no-op if there wasn't one. None if the launch is missing or deleted. */
    readonly unresonate: (id: string, userId: string) => Effect.Effect<Option.Option<Launch>>
    /** Soft-delete; only the author may. */
    readonly remove: (id: string, userId: string) => Effect.Effect<void, LaunchNotFound | NotYourLaunch>
    /** What a planet has launched (no echoes), newest first: the latest `PROFILE_LAUNCHES`. */
    readonly byPlanet: (planetId: string, viewer: Option.Option<string>) => Effect.Effect<ReadonlyArray<Launch>>
    /** A launch's echoes, oldest first. None if it isn't a live top-level launch. */
    readonly echoes: (id: string, viewer: Option.Option<string>) => Effect.Effect<Option.Option<ReadonlyArray<Launch>>>
    /** Echo a live top-level launch. Echoing an echo is refused until ripples exist. */
    readonly echo: (
      id: string,
      planetId: string,
      input: NewLaunch,
    ) => Effect.Effect<Launch, LaunchNotFound | EchoTargetInvalid>
  }
>()("orbit/Launches") {
  static readonly layer = withOrbitSql(
    Layer.effect(
      Launches,
      Effect.gen(function* () {
        const sql = yield* SqlClient

        // Deleting a launch hides its whole thread: an echo is live only while its launch is.
        const liveThread = sql`(p.root_id IS NULL OR EXISTS (SELECT 1 FROM launches r WHERE r.id = p.root_id AND r.deleted_at IS NULL))`

        /** Every column a `Launch` is built from, for rows of `launches p` joined to `planets pr`. */
        const columns = (viewer: Option.Option<string>) => sql`
              p.id, p.planet_id, p.parent_id, p.content, p.created_at,
              pr.handle AS planet_handle, pr.display_name AS planet_display_name,
              (SELECT COUNT(*) FROM launches e WHERE e.parent_id = p.id AND e.deleted_at IS NULL) AS echoes,
              (SELECT COUNT(*) FROM resonances l WHERE l.launch_id = p.id) AS resonances,
              EXISTS (SELECT 1 FROM resonances l WHERE l.launch_id = p.id AND l.planet_id = ${Option.getOrElse(viewer, () => "")}) AS resonated_by_me`

        /** Fills in each launch's preview: its top echoes, for all of them in one query. */
        const withTopEchoes = (viewer: Option.Option<string>, launches: ReadonlyArray<Launch>) =>
          Effect.gen(function* () {
            const ids = launches.filter((l) => l.parentId === null).map((l) => l.id)
            if (ids.length === 0) return launches
            const rows = yield* sql`
              WITH e AS (
                SELECT ${columns(viewer)}
                FROM launches p
                JOIN planets pr ON pr.user_id = p.planet_id
                WHERE p.deleted_at IS NULL AND ${sql.in("p.parent_id", ids)}
              )
              SELECT * FROM (
                SELECT e.*, ROW_NUMBER() OVER (PARTITION BY e.parent_id ORDER BY e.resonances DESC, e.created_at ASC) AS echo_rank
                FROM e
              )
              WHERE echo_rank <= ${TOP_ECHOES}
              ORDER BY echo_rank`.pipe(Effect.flatMap(decodeRows), Effect.orDie)
            // Who joined in: each planet once, the latest to echo first, and how many in all.
            const echoerRows = yield* sql`
              SELECT * FROM (
                SELECT x.parent_id, pr.handle, pr.display_name,
                  ROW_NUMBER() OVER (PARTITION BY x.parent_id ORDER BY x.last_at DESC, x.planet_id) AS n,
                  COUNT(*) OVER (PARTITION BY x.parent_id) AS total
                FROM (
                  SELECT parent_id, planet_id, MAX(created_at) AS last_at FROM launches
                  WHERE deleted_at IS NULL AND ${sql.in("parent_id", ids)}
                  GROUP BY parent_id, planet_id
                ) x
                JOIN planets pr ON pr.user_id = x.planet_id
              )
              WHERE n <= ${ECHOERS_SHOWN}
              ORDER BY n`.pipe(Effect.flatMap(decodeEchoers), Effect.orDie)
            const byLaunch = new Map<string, Array<Launch>>()
            for (const row of rows) {
              const parent = row.parentId ?? ""
              byLaunch.set(parent, [...(byLaunch.get(parent) ?? []), toLaunch(row)])
            }
            const echoers = new Map<string, { people: Array<{ handle: string; displayName: string }>; total: number }>()
            for (const row of echoerRows) {
              const entry = echoers.get(row.parentId) ?? { people: [], total: row.total }
              entry.people.push({ handle: row.handle, displayName: row.displayName })
              echoers.set(row.parentId, entry)
            }
            return launches.map((l) => ({
              ...l,
              topEchoes: byLaunch.get(l.id) ?? [],
              echoers: echoers.get(l.id)?.people ?? [],
              echoerCount: echoers.get(l.id)?.total ?? 0,
            }))
          })

        /** Matching launches, oldest first unless `order` says otherwise (e.g. newest first with a limit). */
        const select = (viewer: Option.Option<string>, where: Fragment, order: Fragment = sql`ORDER BY p.created_at ASC`) =>
          sql`
            SELECT ${columns(viewer)}
            FROM launches p
            JOIN planets pr ON pr.user_id = p.planet_id
            WHERE p.deleted_at IS NULL AND ${liveThread} AND ${where}
            ${order}`.pipe(
            Effect.flatMap(decodeRows),
            Effect.map((rows) => rows.map(toLaunch)),
            Effect.orDie,
          )

        const findById = (id: string, viewer: Option.Option<string>) =>
          select(viewer, sql`p.id = ${id}`).pipe(
            Effect.flatMap((rows) => withTopEchoes(viewer, rows)),
            Effect.map((rows) => Option.fromNullishOr(rows[0])),
          )

        /** The launch (or echo) if it exists and isn't deleted, nor in a deleted thread. */
        const live = (id: string) =>
          sql<{ planetId: string; parentId: string | null }>`
            SELECT p.planet_id, p.parent_id FROM launches p
            WHERE p.id = ${id} AND p.deleted_at IS NULL AND ${liveThread}`.pipe(
            Effect.map((rows) => Option.fromNullishOr(rows[0])),
            Effect.orDie,
          )

        const now = Effect.map(DateTime.now, DateTime.formatIso)

        return Launches.of({
          field: Effect.fn("Launches.field")(function* (window, viewer, sort) {
            const cutoff =
              window === "all"
                ? null
                : DateTime.formatIso(DateTime.subtract(yield* DateTime.now, { days: WINDOW_DAYS[window] }))
            const where =
              cutoff === null ? sql`p.parent_id IS NULL` : sql`p.parent_id IS NULL AND p.created_at >= ${cutoff}`
            return rankFeed(yield* withTopEchoes(viewer, yield* select(viewer, where)), sort, DateTime.toEpochMillis(yield* DateTime.now))
          }),
          findById,
          byPlanet: Effect.fn("Launches.byPlanet")(function* (planetId, viewer) {
            const launches = yield* select(
              viewer,
              sql`p.planet_id = ${planetId} AND p.parent_id IS NULL`,
              sql`ORDER BY p.created_at DESC LIMIT ${PROFILE_LAUNCHES}`,
            )
            return yield* withTopEchoes(viewer, launches)
          }),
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
          echoes: Effect.fn("Launches.echoes")(function* (id, viewer) {
            const target = yield* live(id)
            if (Option.isNone(target) || target.value.parentId !== null) return Option.none()
            return Option.some(yield* select(viewer, sql`p.parent_id = ${id}`))
          }),
          echo: Effect.fn("Launches.echo")(function* (id, planetId, input) {
            const target = yield* live(id)
            if (Option.isNone(target)) return yield* new LaunchNotFound({ id })
            if (target.value.parentId !== null) return yield* new EchoTargetInvalid({ id })
            const row = yield* LaunchRow.insert
              .makeEffect({ planetId, content: input.content, parentId: id, rootId: id, driftedFromId: null, deletedAt: null })
              .pipe(Effect.orDie)
            const encoded = yield* Schema.encodeEffect(LaunchRow.insert)(row).pipe(Effect.orDie)
            yield* sql`INSERT INTO launches ${sql.insert(encoded)}`.pipe(Effect.orDie)
            return Option.getOrThrow(yield* findById(row.id, Option.some(planetId)))
          }),
        })
      }),
    ),
  )
}

/** An echo takes more effort than a resonance, so it counts for this many of them. */
const ECHO_WEIGHT = 2
/** How fast pull fades. Higher: yesterday's hit drops sooner. 1.5 is close to Hacker News's 1.8, a little kinder to older launches. */
const GRAVITY = 1.5
/** Added to the age, so a minute-old launch with one resonance doesn't outrank everything. */
const HEAD_START_HOURS = 2

/**
 * How strongly a launch is pulling right now: its responses, divided by a
 * power of its age. The `+ 1` lets a launch nobody has answered yet still
 * rank by freshness.
 */
export const trendingScore = (launch: Launch, now: number): number => {
  const hours = Math.max(0, now - Date.parse(launch.createdAt)) / 3_600_000
  return (launch.resonances + ECHO_WEIGHT * launch.echoes + 1) / (hours + HEAD_START_HOURS) ** GRAVITY
}

/**
 * Decides the order launches appear in the feed. They arrive oldest first and
 * stay that way unless an order is asked for. Never mutates `launches`.
 */
export const rankFeed = (launches: ReadonlyArray<Launch>, sort: FeedSort | undefined, now: number): ReadonlyArray<Launch> => {
  if (sort === undefined) return launches
  const newestFirst = (a: Launch, b: Launch) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  if (sort === "latest") return [...launches].sort(newestFirst)
  return [...launches].sort((a, b) => trendingScore(b, now) - trendingScore(a, now) || newestFirst(a, b))
}
