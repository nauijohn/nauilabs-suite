import { Context, DateTime, Effect, Layer, Option, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import type { Fragment } from "effect/sql/Statement"
import { withOrbitSql } from "../../db.ts"
import { CannotOrbitYourself, HandleTaken, PlanetExists, PlanetNotFound, PlanetRequired } from "../contracts/errors.ts"
import type { NewPlanet } from "../contracts/requests.ts"
import type { Planet } from "../contracts/responses.ts"
import { PlanetRow } from "../models/planet.ts"

/** Handles compare and store lowercase, so "Imani" and "imani" are the same handle. */
export const normalizeHandle = (raw: string): string => raw.toLowerCase()

/** How many planets a search returns, and how many newest planets an empty search shows. */
export const SEARCH_LIMIT = 20
export const NEWEST_LIMIT = 12
/** How many satellites the Field's map circles around a planet: the latest to join its orbit. */
export const MAP_SATELLITES = 24

/** Makes `%`, `_` and `\` match themselves in a LIKE pattern (with ESCAPE '\'). */
const likeLiteral = (text: string) => text.replace(/[\\%_]/g, (c) => `\\${c}`)

/** One planet as the query returns it, before it is shaped into the API's `Planet`. */
const PlanetQueryRow = Schema.Struct({
  userId: Schema.String,
  handle: Schema.String,
  displayName: Schema.String,
  bio: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  satellites: Schema.Number,
  orbiting: Schema.Number,
  orbitedByMe: Schema.Number,
  orbitsMe: Schema.Number,
})
const decodeRows = Schema.decodeUnknownEffect(Schema.Array(PlanetQueryRow))
const toPlanet = (row: typeof PlanetQueryRow.Type): Planet => ({
  ...row,
  orbitedByMe: row.orbitedByMe === 1,
  orbitsMe: row.orbitsMe === 1,
})

/** Planets: who has set up Orbit, how they're shown, and who orbits whom. */
export class Planets extends Context.Service<
  Planets,
  {
    readonly create: (userId: string, input: NewPlanet) => Effect.Effect<Planet, HandleTaken | PlanetExists>
    readonly findByUserId: (userId: string, viewer?: Option.Option<string>) => Effect.Effect<Option.Option<Planet>>
    readonly findByHandle: (handle: string, viewer?: Option.Option<string>) => Effect.Effect<Option.Option<Planet>>
    /** Handles and names matching `query` (exact handle first); the newest planets when it's empty. */
    readonly search: (query: string, viewer: Option.Option<string>) => Effect.Effect<ReadonlyArray<Planet>>
    /** Who orbits a planet, the latest to join first: at most `MAP_SATELLITES`. */
    readonly satellites: (planetId: string, viewer: Option.Option<string>) => Effect.Effect<ReadonlyArray<Planet>>
    /** The satellite starts orbiting the planet with that handle; doing it twice is a no-op. */
    readonly orbit: (satelliteId: string, handle: string) => Effect.Effect<Planet, PlanetNotFound | CannotOrbitYourself>
    /** The satellite leaves that planet's orbit; a no-op if it wasn't in it. */
    readonly leaveOrbit: (satelliteId: string, handle: string) => Effect.Effect<Planet, PlanetNotFound>
    /** Fails with PlanetRequired unless the user has a planet. Every Orbit write calls this first. */
    readonly require: (userId: string) => Effect.Effect<void, PlanetRequired>
  }
>()("orbit/Planets") {
  static readonly layer = withOrbitSql(
    Layer.effect(
      Planets,
      Effect.gen(function* () {
        const sql = yield* SqlClient

        // A planet, its follow counts, and how it relates to the viewer. Deleted planets don't exist as far as the API is concerned.
        const select = (viewer: Option.Option<string>, where: Fragment, tail: Fragment = sql``) => {
          const me = Option.getOrElse(viewer, () => "")
          return sql`
            SELECT p.user_id, p.handle, p.display_name, p.bio, p.created_at,
              (SELECT COUNT(*) FROM orbits f WHERE f.planet_id = p.user_id) AS satellites,
              (SELECT COUNT(*) FROM orbits f WHERE f.satellite_id = p.user_id) AS orbiting,
              EXISTS (SELECT 1 FROM orbits f WHERE f.satellite_id = ${me} AND f.planet_id = p.user_id) AS orbited_by_me,
              EXISTS (SELECT 1 FROM orbits f WHERE f.satellite_id = p.user_id AND f.planet_id = ${me}) AS orbits_me
            FROM planets p
            WHERE p.deleted_at IS NULL AND ${where}
            ${tail}`.pipe(
            Effect.flatMap(decodeRows),
            Effect.map((rows) => rows.map(toPlanet)),
            Effect.orDie,
          )
        }
        const first = (rows: ReadonlyArray<Planet>) => Option.fromNullishOr(rows[0])

        const findByUserId = (userId: string, viewer: Option.Option<string> = Option.none()) =>
          select(viewer, sql`p.user_id = ${userId}`).pipe(Effect.map(first))
        const findByHandle = (handle: string, viewer: Option.Option<string> = Option.none()) =>
          select(viewer, sql`p.handle = ${normalizeHandle(handle)}`).pipe(Effect.map(first))

        /** The planet behind a handle, as `satelliteId` sees it after the change; 404 if there isn't one. */
        const target = (handle: string) =>
          Effect.flatMap(findByHandle(handle), (found) =>
            Option.isSome(found) ? Effect.succeed(found.value) : Effect.fail(new PlanetNotFound({})),
          )
        const seenBy = (planet: Planet, satelliteId: string) =>
          Effect.map(findByUserId(planet.userId, Option.some(satelliteId)), Option.getOrThrow)

        return Planets.of({
          findByUserId,
          findByHandle,
          search: Effect.fn("Planets.search")(function* (query, viewer) {
            const term = query.trim().replace(/^@/, "").toLowerCase()
            if (term === "") return yield* select(viewer, sql`1 = 1`, sql`ORDER BY p.created_at DESC LIMIT ${NEWEST_LIMIT}`)
            const like = likeLiteral(term)
            const starts = `${like}%`
            const contains = `%${like}%`
            return yield* select(
              viewer,
              sql`(p.handle LIKE ${starts} ESCAPE '\\' OR lower(p.display_name) LIKE ${contains} ESCAPE '\\')`,
              sql`ORDER BY CASE
                    WHEN p.handle = ${term} THEN 0
                    WHEN p.handle LIKE ${starts} ESCAPE '\\' THEN 1
                    WHEN lower(p.display_name) LIKE ${starts} ESCAPE '\\' THEN 2
                    ELSE 3 END,
                  lower(p.display_name), p.handle
                  LIMIT ${SEARCH_LIMIT}`,
            )
          }),
          satellites: (planetId, viewer) =>
            select(
              viewer,
              sql`EXISTS (SELECT 1 FROM orbits o WHERE o.satellite_id = p.user_id AND o.planet_id = ${planetId})`,
              // rowid settles two orbits stamped in the same millisecond.
              sql`ORDER BY (SELECT o.created_at FROM orbits o WHERE o.satellite_id = p.user_id AND o.planet_id = ${planetId}) DESC,
                           (SELECT o.rowid FROM orbits o WHERE o.satellite_id = p.user_id AND o.planet_id = ${planetId}) DESC
                  LIMIT ${MAP_SATELLITES}`,
            ),
          orbit: Effect.fn("Planets.orbit")(function* (satelliteId, handle) {
            const planet = yield* target(handle)
            if (planet.userId === satelliteId) return yield* new CannotOrbitYourself({})
            const at = DateTime.formatIso(yield* DateTime.now)
            yield* sql`INSERT INTO orbits (satellite_id, planet_id, created_at) VALUES (${satelliteId}, ${planet.userId}, ${at})
                       ON CONFLICT (satellite_id, planet_id) DO NOTHING`.pipe(Effect.orDie)
            return yield* seenBy(planet, satelliteId)
          }),
          leaveOrbit: Effect.fn("Planets.leaveOrbit")(function* (satelliteId, handle) {
            const planet = yield* target(handle)
            yield* sql`DELETE FROM orbits WHERE satellite_id = ${satelliteId} AND planet_id = ${planet.userId}`.pipe(Effect.orDie)
            return yield* seenBy(planet, satelliteId)
          }),
          require: (userId) =>
            Effect.flatMap(findByUserId(userId), (found) =>
              Option.isSome(found) ? Effect.void : Effect.fail(new PlanetRequired({})),
            ),
          create: Effect.fn("Planets.create")(function* (userId, input) {
            if (Option.isSome(yield* findByUserId(userId))) return yield* new PlanetExists({})
            const handle = normalizeHandle(input.handle)
            const row = yield* PlanetRow.insert.makeEffect({
              userId,
              handle,
              displayName: input.displayName,
              bio: input.bio === undefined || input.bio === "" ? null : input.bio,
              deletedAt: null,
            }).pipe(Effect.orDie)
            const encoded = yield* Schema.encodeEffect(PlanetRow.insert)(row).pipe(Effect.orDie)
            yield* sql`INSERT INTO planets ${sql.insert(encoded)}`.pipe(
              Effect.catchTag("SqlError", (e) =>
                e.reason._tag !== "UniqueViolation"
                  ? Effect.die(e)
                  : // Lost a race: either this user just got a planet, or someone took the handle.
                    Effect.flatMap(findByUserId(userId), (mine) =>
                      Effect.fail(Option.isSome(mine) ? new PlanetExists({}) : new HandleTaken({ handle })),
                    ),
              ),
            )
            return Option.getOrThrow(yield* findByUserId(userId))
          }),
        })
      }),
    ),
  )
}
