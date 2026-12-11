import { Effect, Layer } from "effect"
import type { SqlClient } from "effect/sql/SqlClient"
import { TestClock } from "effect/testing"
import { DbTest } from "./db.ts"

/** Runs an effect against a fresh in-memory DB, the given service layers, and a TestClock. */
export const runWith =
  <ROut>(services: Layer.Layer<ROut, never, SqlClient>) =>
  <A, E>(eff: Effect.Effect<A, E, ROut | SqlClient>): Promise<A> =>
    Effect.runPromise(
      eff.pipe(Effect.provide(services.pipe(Layer.provideMerge(DbTest))), Effect.provide(TestClock.layer())) as Effect.Effect<A, E>,
    )
