import { Effect, Layer } from "effect"
import type { SqlClient } from "effect/sql/SqlClient"
import { TestClock } from "effect/testing"
import { DbTest, OrbitDbTest } from "./db.ts"
import { type OrbitSql, withOrbitSql } from "../modules/orbit/db.ts"

/** Runs an effect against a fresh in-memory DB, the given service layers, and a TestClock. */
export const runWith =
  <ROut>(services: Layer.Layer<ROut, never, SqlClient>) =>
  <A, E>(eff: Effect.Effect<A, E, ROut | SqlClient>): Promise<A> =>
    Effect.runPromise(
      eff.pipe(Effect.provide(services.pipe(Layer.provideMerge(DbTest))), Effect.provide(TestClock.layer())) as Effect.Effect<A, E>,
    )

/** Runs an effect against fresh in-memory Orbit (and platform) databases, with Orbit service layers wired to OrbitSql. */
export const runOrbit =
  <ROut>(services: Layer.Layer<ROut, never, SqlClient | OrbitSql>) =>
  <A, E>(eff: Effect.Effect<A, E, ROut | OrbitSql>): Promise<A> =>
    Effect.runPromise(
      eff.pipe(
        Effect.provide((withOrbitSql(services) as Layer.Layer<ROut, never, OrbitSql>).pipe(Layer.provideMerge(OrbitDbTest))),
        Effect.provide(TestClock.layer()),
      ) as Effect.Effect<A, E>,
    )
