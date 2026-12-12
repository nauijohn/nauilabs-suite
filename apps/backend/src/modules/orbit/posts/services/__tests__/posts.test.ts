import { describe, expect, test } from "bun:test"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Layer, Option } from "effect"
import { TestClock } from "effect/testing"
import { runOrbit } from "../../../../../test/run.ts"
import { OrbitSql, orbitDbLayer } from "../../../db.ts"
import { Profiles } from "../../../profiles/services/profiles.ts"
import { Posts } from "../posts.ts"

const services = Layer.mergeAll(Posts.layer, Profiles.layer)

describe("Posts service", () => {
  test("replies aren't in the Field", () =>
    runOrbit(services)(
      Effect.gen(function* () {
        yield* (yield* Profiles).create("u1", { handle: "imani", displayName: "Imani" })
        const posts = yield* Posts
        const top = yield* posts.create("u1", { content: "a launch" })
        const sql = yield* OrbitSql
        yield* sql`INSERT INTO posts (id, author_id, content, parent_id, root_id, branched_from_id, created_at, deleted_at)
                   VALUES (${"echo-1"}, ${"u1"}, ${"an echo"}, ${top.id}, ${top.id}, NULL, ${top.createdAt}, NULL)`
        const field = yield* posts.field("all", Option.none())
        expect(field.map((p) => p.id)).toEqual([top.id])
      }),
    ))

  test("posts survive a new connection to the same file", async () => {
    const file = join(mkdtempSync(join(tmpdir(), "orbit-")), "orbit.sqlite")
    const onFile = <A, E>(eff: Effect.Effect<A, E, Posts | Profiles>) =>
      Effect.runPromise(
        eff.pipe(Effect.provide(services.pipe(Layer.provideMerge(orbitDbLayer(file)))), Effect.provide(TestClock.layer())) as Effect.Effect<A, E>,
      )
    await onFile(
      Effect.gen(function* () {
        yield* (yield* Profiles).create("u1", { handle: "imani", displayName: "Imani" })
        yield* (yield* Posts).create("u1", { content: "still here" })
      }),
    )
    const field = await onFile(Effect.gen(function* () { return yield* (yield* Posts).field("all", Option.none()) }))
    expect(field.map((p) => p.content)).toEqual(["still here"])
  })
})
