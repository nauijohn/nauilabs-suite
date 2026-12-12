import { Context, Effect, Layer, Option, Schema } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import * as SqlSchema from "effect/sql/SqlSchema"
import type { Fragment } from "effect/sql/Statement"
import { withOrbitSql } from "../../db.ts"
import { HandleTaken, PlanetExists, PlanetRequired } from "../contracts/errors.ts"
import type { NewPlanet } from "../contracts/requests.ts"
import { Planet } from "../contracts/responses.ts"
import { PlanetRow } from "../models/planet.ts"

/** Handles compare and store lowercase, so "Imani" and "imani" are the same handle. */
export const normalizeHandle = (raw: string): string => raw.toLowerCase()

/** Planets: who has set up Orbit, and how they're shown. */
export class Planets extends Context.Service<
  Planets,
  {
    readonly create: (userId: string, input: NewPlanet) => Effect.Effect<Planet, HandleTaken | PlanetExists>
    readonly findByUserId: (userId: string) => Effect.Effect<Option.Option<Planet>>
    readonly findByHandle: (handle: string) => Effect.Effect<Option.Option<Planet>>
    /** Fails with PlanetRequired unless the user has a planet. Every Orbit write calls this first. */
    readonly require: (userId: string) => Effect.Effect<void, PlanetRequired>
  }
>()("orbit/Planets") {
  static readonly layer = withOrbitSql(
    Layer.effect(
      Planets,
      Effect.gen(function* () {
        const sql = yield* SqlClient

        // A planet plus its follow counts. Deleted planets don't exist as far as the API is concerned.
        const select = (where: Fragment) => sql`
          SELECT p.user_id, p.handle, p.display_name, p.bio, p.created_at,
            (SELECT COUNT(*) FROM orbits f WHERE f.planet_id = p.user_id) AS satellites,
            (SELECT COUNT(*) FROM orbits f WHERE f.satellite_id = p.user_id) AS orbiting
          FROM planets p
          WHERE p.deleted_at IS NULL AND ${where}`

        const byUserId = SqlSchema.findOneOption({
          Request: Schema.String,
          Result: Planet,
          execute: (userId) => select(sql`p.user_id = ${userId}`),
        })
        const byHandle = SqlSchema.findOneOption({
          Request: Schema.String,
          Result: Planet,
          execute: (handle) => select(sql`p.handle = ${handle}`),
        })

        const findByUserId = (userId: string) => byUserId(userId).pipe(Effect.orDie)

        return Planets.of({
          findByUserId,
          findByHandle: (handle) => byHandle(normalizeHandle(handle)).pipe(Effect.orDie),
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
