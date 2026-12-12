import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp, type TestClient } from "../../../../test/app.ts"
import { createPlanet, ORBIT, problemType, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"
type Planet = { handle: string; satellites: number; orbitedByMe: boolean; orbitsMe: boolean }

/** A signed-up user with a planet, on their own client. */
const planet = async (c: TestClient, handle: string) => {
  await signup(c, `${handle}@b.co`)
  await createPlanet(c, handle, handle)
  return c
}
const orbit = (c: TestClient, handle: string) => c.fetch(`${ORBIT}/planets/handle/${handle}/orbit`, { method: "POST" })
const satellites = async (c: TestClient, handle: string) => {
  const res = await c.fetch(`${ORBIT}/planets/handle/${handle}/satellites`)
  expect(res.status).toBe(200)
  return (await res.json()) as Array<Planet>
}

describe("a planet's satellites", () => {
  test("an unknown handle is 404 planet-not-found", async () => {
    app = await makeTestApp()
    const res = await app.fetch(`${ORBIT}/planets/handle/nobody/satellites`)
    expect(res.status).toBe(404)
    expect(await problemType(res)).toBe(`${PROBLEM}planet-not-found`)
  })

  test("a planet nobody orbits has no satellites", async () => {
    app = await makeTestApp()
    await planet(app, "imani")
    expect(await satellites(app, "imani")).toEqual([])
  })

  test("lists satellites, the latest to join orbit first", async () => {
    app = await makeTestApp()
    await planet(app, "imani")
    await orbit(await planet(app.client(), "ana"), "imani")
    await orbit(await planet(app.client(), "ben"), "imani")
    expect((await satellites(app.client(), "IMANI")).map((p) => p.handle)).toEqual(["ben", "ana"])
  })

  test("does not list planets the planet itself orbits", async () => {
    app = await makeTestApp()
    await planet(app, "imani")
    await planet(app.client(), "cy")
    await orbit(app, "cy")
    expect(await satellites(app, "imani")).toEqual([])
  })

  test("fills orbitedByMe and orbitsMe for a signed-in viewer", async () => {
    app = await makeTestApp()
    await planet(app, "imani")
    await orbit(await planet(app.client(), "ana"), "imani")
    await orbit(await planet(app.client(), "ben"), "imani")
    await orbit(app, "ana")
    const seen = await satellites(app, "imani")
    expect(seen.find((p) => p.handle === "ana")).toMatchObject({ orbitedByMe: true, orbitsMe: true })
    expect(seen.find((p) => p.handle === "ben")).toMatchObject({ orbitedByMe: false, orbitsMe: true })
    for (const p of await satellites(app.client(), "imani")) expect(p).toMatchObject({ orbitedByMe: false, orbitsMe: false })
  })

  test("returns at most 24", async () => {
    app = await makeTestApp()
    await planet(app, "imani")
    for (let i = 0; i < 26; i++) await orbit(await planet(app.client(), `sat${i}`), "imani")
    expect(await satellites(app, "imani")).toHaveLength(24)
    const profile = (await (await app.fetch(`${ORBIT}/planets/handle/imani`)).json()) as Planet
    expect(profile.satellites).toBe(26)
  }, 30_000)
})
