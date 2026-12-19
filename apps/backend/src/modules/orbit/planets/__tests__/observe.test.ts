import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp, type TestClient } from "../../../../test/app.ts"
import { createPlanet, json, ORBIT, problemType, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"
type Planet = {
  userId: string
  handle: string
  displayName: string
  satellites: number
  orbiting: number
  orbitedByMe: boolean
  orbitsMe: boolean
}

/** A signed-up user with a planet, on their own client. */
const planet = async (c: TestClient, handle: string, displayName = handle) => {
  await signup(c, `${handle}@b.co`)
  await createPlanet(c, handle, displayName)
  return c
}
const search = async (c: TestClient, q?: string) => {
  const res = await c.fetch(`${ORBIT}/planets${q === undefined ? "" : `?q=${encodeURIComponent(q)}`}`)
  return { status: res.status, found: res.status === 200 ? ((await res.json()) as Array<Planet>) : [] }
}
const orbit = (c: TestClient, handle: string, method = "POST") => c.fetch(`${ORBIT}/planets/handle/${handle}/orbit`, { method })
const profile = async (c: TestClient, handle: string) => (await (await c.fetch(`${ORBIT}/planets/handle/${handle}`)).json()) as Planet

describe("observe: searching planets", () => {
  test("matches handles and names, any case, exact handle first", async () => {
    app = await makeTestApp()
    await planet(app, "june", "June Park")
    await planet(app.client(), "junebug", "Bea Moss")
    await planet(app.client(), "theo", "Theo Juneau")
    await planet(app.client(), "mara", "Mara Lee")
    const { found } = await search(app.client(), "JUNE")
    expect(found.map((p) => p.handle)).toEqual(["june", "junebug", "theo"])
  })

  test("ignores a leading @ and surrounding spaces", async () => {
    app = await makeTestApp()
    await planet(app, "june", "June Park")
    expect((await search(app.client(), "  @jun ")).found.map((p) => p.handle)).toEqual(["june"])
  })

  test("finds a word inside a name", async () => {
    app = await makeTestApp()
    await planet(app, "june", "June Park")
    expect((await search(app.client(), "park")).found.map((p) => p.handle)).toEqual(["june"])
  })

  test("treats % and _ as plain characters", async () => {
    app = await makeTestApp()
    await planet(app, "mara_lee", "Mara")
    await planet(app.client(), "maraxlee", "Other")
    expect((await search(app.client(), "mara_")).found.map((p) => p.handle)).toEqual(["mara_lee"])
    expect((await search(app.client(), "%")).found).toEqual([])
  })

  test("an empty search shows the newest planets", async () => {
    app = await makeTestApp()
    await planet(app, "first")
    app.advance("1 minute")
    await planet(app.client(), "second")
    expect((await search(app.client())).found.map((p) => p.handle)).toEqual(["second", "first"])
    expect((await search(app.client(), "   ")).found.map((p) => p.handle)).toEqual(["second", "first"])
  })

  test("a search longer than 50 characters is 400", async () => {
    app = await makeTestApp()
    expect((await search(app.client(), "x".repeat(51))).status).toBe(400)
  })
})

describe("observe: orbiting", () => {
  test("orbiting answers with the planet's new counts, seen from both sides", async () => {
    app = await makeTestApp()
    const imani = await planet(app, "imani")
    const june = await planet(app.client(), "june")
    const res = await orbit(imani, "june")
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ handle: "june", satellites: 1, orbitedByMe: true, orbitsMe: false })
    expect(await profile(june, "imani")).toMatchObject({ orbiting: 1, orbitedByMe: false, orbitsMe: true })
    expect(await profile(app.client(), "june")).toMatchObject({ satellites: 1, orbitedByMe: false, orbitsMe: false })
  })

  test("orbiting twice, or leaving twice, changes nothing", async () => {
    app = await makeTestApp()
    const imani = await planet(app, "imani")
    await planet(app.client(), "june")
    await orbit(imani, "june")
    expect(await (await orbit(imani, "june")).json()).toMatchObject({ satellites: 1 })
    expect(await (await orbit(imani, "june", "DELETE")).json()).toMatchObject({ satellites: 0, orbitedByMe: false })
    expect((await orbit(imani, "june", "DELETE")).status).toBe(200)
  })

  test("search results say who you orbit", async () => {
    app = await makeTestApp()
    const imani = await planet(app, "imani")
    await planet(app.client(), "june")
    await orbit(imani, "june")
    expect((await search(imani, "june")).found[0]).toMatchObject({ orbitedByMe: true })
  })

  test("you can't orbit yourself", async () => {
    app = await makeTestApp()
    const imani = await planet(app, "imani")
    const res = await orbit(imani, "IMANI")
    expect(res.status).toBe(409)
    expect(await problemType(res)).toBe(`${PROBLEM}cannot-orbit-yourself`)
  })

  test("orbiting a missing planet is 404", async () => {
    app = await makeTestApp()
    const imani = await planet(app, "imani")
    expect((await orbit(imani, "nobody")).status).toBe(404)
  })

  test("signed out is 401; without a planet, 403", async () => {
    app = await makeTestApp()
    await planet(app, "june")
    expect((await orbit(app.client(), "june")).status).toBe(401)
    const noPlanet = app.client()
    await signup(noPlanet, "no@planet.co")
    const res = await orbit(noPlanet, "june")
    expect(res.status).toBe(403)
    expect(await problemType(res)).toBe(`${PROBLEM}planet-required`)
  })
})

describe("observe: a planet's launches", () => {
  test("newest first, top-level only, deleted ones hidden", async () => {
    app = await makeTestApp()
    const june = await planet(app, "june")
    const launch = async (content: string) =>
      (await (await june.fetch(`${ORBIT}/launches`, json({ content }))).json()) as { id: string }
    const first = await launch("first")
    app.advance("1 minute")
    await launch("second")
    app.advance("1 minute")
    const gone = await launch("gone")
    await june.fetch(`${ORBIT}/launches/${first.id}/echoes`, json({ content: "an echo" }))
    await june.fetch(`${ORBIT}/launches/${gone.id}`, { method: "DELETE" })
    const res = await app.client().fetch(`${ORBIT}/planets/handle/June/launches`)
    expect(res.status).toBe(200)
    expect(((await res.json()) as Array<{ content: string }>).map((l) => l.content)).toEqual(["second", "first"])
  })

  test("a profile shows the 50 newest launches, not every one ever made", async () => {
    app = await makeTestApp()
    const june = await planet(app, "june")
    for (let i = 1; i <= 51; i++) {
      await june.fetch(`${ORBIT}/launches`, json({ content: `launch ${i}` }))
      app.advance("1 second")
    }
    const res = await app.client().fetch(`${ORBIT}/planets/handle/june/launches`)
    const contents = ((await res.json()) as Array<{ content: string }>).map((l) => l.content)
    expect(contents.length).toBe(50)
    expect(contents[0]).toBe("launch 51")
    expect(contents[49]).toBe("launch 2")
  })

  test("an unknown planet's launches are 404", async () => {
    app = await makeTestApp()
    const res = await app.client().fetch(`${ORBIT}/planets/handle/nobody/launches`)
    expect(res.status).toBe(404)
    expect(await problemType(res)).toBe(`${PROBLEM}planet-not-found`)
  })
})
