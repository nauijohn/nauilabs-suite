import { describe, expect, test } from "bun:test"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Layer, Option } from "effect"
import { TestClock } from "effect/testing"
import { runOrbit } from "../../../../../test/run.ts"
import { OrbitSql, orbitDbLayer } from "../../../db.ts"
import { Planets } from "../../../planets/services/planets.ts"
import { Launches } from "../launches.ts"

const services = Layer.mergeAll(Launches.layer, Planets.layer)

describe("Launches service", () => {
  test("replies aren't in the Field", () =>
    runOrbit(services)(
      Effect.gen(function* () {
        yield* (yield* Planets).create("u1", { handle: "imani", displayName: "Imani" })
        const launches = yield* Launches
        const top = yield* launches.create("u1", { content: "a launch" })
        const sql = yield* OrbitSql
        yield* sql`INSERT INTO launches (id, planet_id, content, parent_id, root_id, drifted_from_id, created_at, deleted_at)
                   VALUES (${"echo-1"}, ${"u1"}, ${"an echo"}, ${top.id}, ${top.id}, NULL, ${top.createdAt}, NULL)`
        const field = yield* launches.field("all", Option.none())
        expect(field.map((p) => p.id)).toEqual([top.id])
      }),
    ))

  test("launches survive a new connection to the same file", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "orbit-")), "orbit.sqlite")
    const onFile = <A, E>(eff: Effect.Effect<A, E, Launches | Planets>) =>
      Effect.runPromise(
        eff.pipe(Effect.provide(services.pipe(Layer.provideMerge(orbitDbLayer(file)))), Effect.provide(TestClock.layer())) as Effect.Effect<A, E>,
      )
    await onFile(
      Effect.gen(function* () {
        yield* (yield* Planets).create("u1", { handle: "imani", displayName: "Imani" })
        yield* (yield* Launches).create("u1", { content: "still here" })
      }),
    )
    const field = await onFile(Effect.gen(function* () { return yield* (yield* Launches).field("all", Option.none()) }))
    expect(field.map((p) => p.content)).toEqual(["still here"])
  })
})
