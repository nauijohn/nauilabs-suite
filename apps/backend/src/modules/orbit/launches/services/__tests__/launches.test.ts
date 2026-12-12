import { describe, expect, test } from "bun:test"
import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { Effect, Layer, Option } from "effect"
import { TestClock } from "effect/testing"
import { runOrbit } from "../../../../../test/run.ts"
import { OrbitSql, orbitDbLayer } from "../../../db.ts"
import { Planets } from "../../../planets/services/planets.ts"
import type { Launch } from "../../contracts/responses.ts"
import { Launches, rankFeed, trendingScore } from "../launches.ts"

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

const NOW = Date.parse("2026-06-10T12:00:00.000Z")
const HOUR = 3_600_000
const sample = (id: string, hoursOld: number, resonances = 0, echoes = 0): Launch => ({
  id,
  planetId: "u1",
  parentId: null,
  content: id,
  resonances,
  resonatedByMe: false,
  echoes,
  topEchoes: [],
  echoers: [],
  echoerCount: 0,
  planet: { handle: "imani", displayName: "Imani" },
  createdAt: new Date(NOW - hoursOld * HOUR).toISOString(),
})
const ids = (launches: ReadonlyArray<Launch>) => launches.map((l) => l.id)

describe("rankFeed", () => {
  // They arrive from the database oldest first.
  const arrived = [sample("old", 48), sample("middle", 24), sample("new", 1)]

  test("with no order asked for, they stay as they arrived: oldest first", () => {
    expect(ids(rankFeed(arrived, undefined, NOW))).toEqual(["old", "middle", "new"])
  })

  test("latest is newest first", () => {
    expect(ids(rankFeed(arrived, "latest", NOW))).toEqual(["new", "middle", "old"])
  })

  test("trending puts a launch people are responding to above a quiet one of the same age", () => {
    const launches = [sample("quiet", 5), sample("resonating", 5, 6), sample("discussed", 5, 0, 6)]
    // An echo takes more effort than a resonance, so it counts for more.
    expect(ids(rankFeed(launches, "trending", NOW))).toEqual(["discussed", "resonating", "quiet"])
  })

  test("trending fades with age: an hour-old launch with some pull beats a week-old hit", () => {
    const launches = [sample("last-week", 7 * 24, 40, 10), sample("fresh", 1, 4, 1)]
    expect(ids(rankFeed(launches, "trending", NOW))).toEqual(["fresh", "last-week"])
  })

  test("trending breaks a tie with the newer launch", () => {
    expect(ids(rankFeed([sample("a", 3), sample("b", 2)], "trending", NOW))).toEqual(["b", "a"])
  })

  test("it never reorders the array it was given", () => {
    const launches = [...arrived]
    rankFeed(launches, "trending", NOW)
    rankFeed(launches, "latest", NOW)
    expect(ids(launches)).toEqual(["old", "middle", "new"])
  })

  test("a launch dated in the future (a clock that is off) is scored as brand new, not as infinitely hot", () => {
    expect(Number.isFinite(trendingScore(sample("ahead", -5, 3), NOW))).toBe(true)
    expect(trendingScore(sample("ahead", -5, 3), NOW)).toBe(trendingScore(sample("now", 0, 3), NOW))
  })
})
