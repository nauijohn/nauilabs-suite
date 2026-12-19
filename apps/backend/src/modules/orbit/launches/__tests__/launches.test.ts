import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp, type TestClient } from "../../../../test/app.ts"
import { createPlanet, json, ORBIT, problemType, refresh, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"
type Launch = { id: string; planetId: string; content: string; resonances: number; resonatedByMe: boolean; planet: { handle: string; displayName: string } }

const launch = async (c: TestClient, content = "First light") =>
  (await (await c.fetch(`${ORBIT}/launches`, json({ content }))).json()) as Launch
const field = async (c: TestClient, query = "") => (await (await c.fetch(`${ORBIT}/launches${query}`)).json()) as Array<Launch>
const resonate = (c: TestClient, id: string) => c.fetch(`${ORBIT}/launches/${id}/resonance`, { method: "POST" })
const unresonate = (c: TestClient, id: string) => c.fetch(`${ORBIT}/launches/${id}/resonance`, { method: "DELETE" })
const remove = (c: TestClient, id: string) => c.fetch(`${ORBIT}/launches/${id}`, { method: "DELETE" })

/** A signed-up user with a planet. */
const planet = async (c: TestClient, email = "a@b.co", handle = "imani") => {
  const user = (await (await signup(c, email)).json()) as { id: string }
  await createPlanet(c, handle, handle === "imani" ? "Imani" : handle)
  return user
}

describe("orbit launches: reading", () => {
  test("?sort=latest is newest first, ?sort=trending leads with what people respond to", async () => {
    app = await makeTestApp()
    await planet(app)
    const first = await launch(app, "first")
    app.advance("1 minute")
    await refresh(app)
    await launch(app, "second")
    app.advance("1 minute")
    await refresh(app)
    await launch(app, "third")
    await resonate(app, first.id)
    expect((await field(app)).map((p) => p.content)).toEqual(["first", "second", "third"])
    expect((await field(app, "?sort=latest")).map((p) => p.content)).toEqual(["third", "second", "first"])
    expect((await field(app, "?sort=trending")).map((p) => p.content)[0]).toBe("first")
  })

  test("an order the API doesn't know is refused", async () => {
    app = await makeTestApp()
    expect((await app.fetch(`${ORBIT}/launches?sort=loudest`)).status).toBe(400)
  })

  test("the Field is public and starts empty", async () => {
    app = await makeTestApp()
    const res = await app.fetch(`${ORBIT}/launches`)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual([])
  })

  test("the Field shows the last 7 days by default", async () => {
    app = await makeTestApp()
    await planet(app)
    await launch(app, "old")
    app.advance("8 days")
    await refresh(app)
    await launch(app, "new")
    expect((await field(app)).map((p) => p.content)).toEqual(["new"])
    expect(await field(app, "?window=7d")).toHaveLength(1)
    expect(await field(app, "?window=30d")).toHaveLength(2)
    expect(await field(app, "?window=all")).toHaveLength(2)
  })

  test("an unknown window is 400", async () => {
    app = await makeTestApp()
    expect((await app.fetch(`${ORBIT}/launches?window=2d`)).status).toBe(400)
  })
})

describe("orbit launches: writing", () => {
  test("writing needs a session", async () => {
    app = await makeTestApp()
    expect((await app.fetch(`${ORBIT}/launches`, json({ content: "hi" }))).status).toBe(401)
    expect((await resonate(app, "x")).status).toBe(401)
    expect((await unresonate(app, "x")).status).toBe(401)
    expect((await remove(app, "x")).status).toBe(401)
  })

  test("writing needs a planet", async () => {
    app = await makeTestApp()
    const author = app.client()
    const launched = (await planet(author), await launch(author))
    await signup(app, "noplanet@b.co")
    const create = await app.fetch(`${ORBIT}/launches`, json({ content: "hi" }))
    expect(create.status).toBe(403)
    expect(await problemType(create)).toBe(`${PROBLEM}planet-required`)
    const liked = await resonate(app, launched.id)
    expect(liked.status).toBe(403)
    expect(await problemType(liked)).toBe(`${PROBLEM}planet-required`)
  })

  test("the signed-in user is the author, whatever the body says", async () => {
    app = await makeTestApp()
    const user = await planet(app)
    const res = await app.fetch(`${ORBIT}/launches`, json({ content: "First light", planetId: "someone-else" }))
    expect(res.status).toBe(201)
    expect(await res.json()).toMatchObject({
      planetId: user.id,
      content: "First light",
      resonances: 0,
      resonatedByMe: false,
      planet: { handle: "imani", displayName: "Imani" },
    })
  })
})

describe("orbit launches: resonating", () => {
  test("resonating twice counts once", async () => {
    app = await makeTestApp()
    await planet(app)
    const launched = await launch(app)
    await resonate(app, launched.id)
    const res = await resonate(app, launched.id)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ resonances: 1, resonatedByMe: true })
  })

  test("taking it back", async () => {
    app = await makeTestApp()
    await planet(app)
    const launched = await launch(app)
    await resonate(app, launched.id)
    expect(await (await unresonate(app, launched.id)).json()).toMatchObject({ resonances: 0, resonatedByMe: false })
    expect(await (await unresonate(app, launched.id)).json()).toMatchObject({ resonances: 0, resonatedByMe: false })
  })

  test("resonatedByMe is per viewer", async () => {
    app = await makeTestApp()
    await planet(app)
    const launched = await launch(app)
    await resonate(app, launched.id)
    const other = app.client()
    await planet(other, "b@b.co", "june")
    expect(await (await other.fetch(`${ORBIT}/launches/${launched.id}`)).json()).toMatchObject({ resonances: 1, resonatedByMe: false })
    expect((await field(app))[0]).toMatchObject({ resonances: 1, resonatedByMe: true })
  })
})

describe("orbit launches: reading with a bad session", () => {
  test("a garbage access cookie still reads", async () => {
    app = await makeTestApp()
    app.setCookie("access_token", "nope")
    expect((await app.fetch(`${ORBIT}/launches`)).status).toBe(200)
  })

  test("an expired session still reads, as a visitor", async () => {
    app = await makeTestApp()
    await planet(app)
    const launched = await launch(app)
    await resonate(app, launched.id)
    app.advance("1 hour")
    const res = await app.fetch(`${ORBIT}/launches`)
    expect(res.status).toBe(200)
    expect(((await res.json()) as Array<Launch>)[0]).toMatchObject({ resonances: 1, resonatedByMe: false })
  })

  test("a rejected access cookie is flagged, so the web app can refresh and read again", async () => {
    app = await makeTestApp()
    await planet(app)
    app.advance("1 hour")
    const res = await app.fetch(`${ORBIT}/launches`)
    expect(res.status).toBe(200)
    expect(res.headers.get("x-access-expired")).toBe("1")
  })

  test("no cookie and a valid cookie are not flagged", async () => {
    app = await makeTestApp()
    expect((await app.fetch(`${ORBIT}/launches`)).headers.get("x-access-expired")).toBeNull()
    await planet(app)
    expect((await app.fetch(`${ORBIT}/launches`)).headers.get("x-access-expired")).toBeNull()
  })
})

describe("orbit launches: deleting", () => {
  test("only the author can delete", async () => {
    app = await makeTestApp()
    await planet(app)
    const launched = await launch(app)
    const other = app.client()
    await planet(other, "b@b.co", "june")
    const res = await remove(other, launched.id)
    expect(res.status).toBe(403)
    expect(await problemType(res)).toBe(`${PROBLEM}not-your-launch`)
  })

  test("a deleted launch is gone", async () => {
    app = await makeTestApp()
    await planet(app)
    const launched = await launch(app)
    expect((await remove(app, launched.id)).status).toBe(204)
    expect(await field(app)).toEqual([])
    for (const res of [await app.fetch(`${ORBIT}/launches/${launched.id}`), await resonate(app, launched.id), await unresonate(app, launched.id), await remove(app, launched.id)]) {
      expect(res.status).toBe(404)
      expect(await problemType(res)).toBe(`${PROBLEM}launch-not-found`)
    }
  })
})
