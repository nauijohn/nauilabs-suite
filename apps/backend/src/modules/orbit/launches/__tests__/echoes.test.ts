import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp, type TestClient } from "../../../../test/app.ts"
import { createPlanet, json, ORBIT, problemType, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"
type Launch = {
  id: string
  planetId: string
  parentId: string | null
  content: string
  resonances: number
  resonatedByMe: boolean
  echoes: number
  planet: { handle: string; displayName: string }
}

const launch = async (c: TestClient, content = "First light") =>
  (await (await c.fetch(`${ORBIT}/launches`, json({ content }))).json()) as Launch
const echo = (c: TestClient, id: string, content = "gorgeous") => c.fetch(`${ORBIT}/launches/${id}/echoes`, json({ content }))
const echoes = (c: TestClient, id: string) => c.fetch(`${ORBIT}/launches/${id}/echoes`)
const getLaunch = async (c: TestClient, id: string) => (await (await c.fetch(`${ORBIT}/launches/${id}`)).json()) as Launch
const field = async (c: TestClient) => (await (await c.fetch(`${ORBIT}/launches`)).json()) as Array<Launch>

/** A signed-up user with a planet, on their own client. */
const planet = async (c: TestClient, email = "a@b.co", handle = "imani") => {
  await signup(c, email)
  await createPlanet(c, handle, handle === "imani" ? "Imani" : handle)
  return c
}

describe("orbit echoes: writing", () => {
  test("echoing a launch returns the echo, pointing at its launch", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const june = await planet(app.client(), "june@b.co", "june")
    const launched = await launch(imani)
    const res = await echo(june, launched.id, "gorgeous")
    expect(res.status).toBe(201)
    expect(await res.json()).toMatchObject({
      parentId: launched.id,
      content: "gorgeous",
      echoes: 0,
      resonances: 0,
      planet: { handle: "june", displayName: "june" },
    })
  })

  test("a launch counts its echoes, and echoes never show in the Field", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    await echo(imani, launched.id, "one")
    await echo(imani, launched.id, "two")
    expect((await getLaunch(imani, launched.id)).echoes).toBe(2)
    const shown = await field(imani)
    expect(shown.map((l) => l.content)).toEqual(["First light"])
    expect(shown[0]).toMatchObject({ echoes: 2, parentId: null })
  })

  test("you need a planet to echo", async () => {
    app = await makeTestApp()
    const launched = await launch(await planet(app))
    const visitor = app.client()
    await signup(visitor, "no@planet.co")
    const res = await echo(visitor, launched.id)
    expect(res.status).toBe(403)
    expect(await problemType(res)).toBe(`${PROBLEM}planet-required`)
  })

  test("signed out, echoing is 401", async () => {
    app = await makeTestApp()
    const launched = await launch(await planet(app))
    expect((await echo(app.client(), launched.id)).status).toBe(401)
  })

  test("an empty or too-long echo is 400", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    expect((await echo(imani, launched.id, "   ")).status).toBe(400)
    expect((await echo(imani, launched.id, "x".repeat(281))).status).toBe(400)
  })

  test("echoing a missing or deleted launch is 404", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const missing = await echo(imani, "no-such-launch")
    expect(missing.status).toBe(404)
    expect(await problemType(missing)).toBe(`${PROBLEM}launch-not-found`)
    const launched = await launch(imani)
    await imani.fetch(`${ORBIT}/launches/${launched.id}`, { method: "DELETE" })
    expect((await echo(imani, launched.id)).status).toBe(404)
  })

  test("you can't echo an echo (ripples come later)", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    const first = (await (await echo(imani, launched.id)).json()) as Launch
    const res = await echo(imani, first.id)
    expect(res.status).toBe(409)
    expect(await problemType(res)).toBe(`${PROBLEM}echo-target-invalid`)
  })
})

describe("orbit echoes: reading", () => {
  test("a thread lists echoes oldest first, for anyone", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    await echo(imani, launched.id, "first")
    app.advance("1 minute")
    await echo(imani, launched.id, "second")
    const res = await echoes(app.client(), launched.id)
    expect(res.status).toBe(200)
    expect(((await res.json()) as Array<Launch>).map((e) => e.content)).toEqual(["first", "second"])
  })

  test("echoes can be resonated with, and say so per viewer", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    const said = (await (await echo(imani, launched.id)).json()) as Launch
    await imani.fetch(`${ORBIT}/launches/${said.id}/resonance`, { method: "POST" })
    const mine = (await (await echoes(imani, launched.id)).json()) as Array<Launch>
    const theirs = (await (await echoes(app.client(), launched.id)).json()) as Array<Launch>
    expect(mine[0]).toMatchObject({ resonances: 1, resonatedByMe: true })
    expect(theirs[0]).toMatchObject({ resonances: 1, resonatedByMe: false })
  })

  test("a deleted echo leaves the thread and the count", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    const said = (await (await echo(imani, launched.id)).json()) as Launch
    expect((await imani.fetch(`${ORBIT}/launches/${said.id}`, { method: "DELETE" })).status).toBe(204)
    expect(await (await echoes(imani, launched.id)).json()).toEqual([])
    expect((await getLaunch(imani, launched.id)).echoes).toBe(0)
  })

  test("only the echo's planet can delete it", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const june = await planet(app.client(), "june@b.co", "june")
    const launched = await launch(imani)
    const said = (await (await echo(june, launched.id)).json()) as Launch
    const res = await imani.fetch(`${ORBIT}/launches/${said.id}`, { method: "DELETE" })
    expect(res.status).toBe(403)
  })

  test("a deleted launch takes its thread with it", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    await echo(imani, launched.id)
    await imani.fetch(`${ORBIT}/launches/${launched.id}`, { method: "DELETE" })
    const res = await echoes(imani, launched.id)
    expect(res.status).toBe(404)
    expect(await problemType(res)).toBe(`${PROBLEM}launch-not-found`)
  })

  test("asking for an echo's echoes is 404: only launches have threads", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    const said = (await (await echo(imani, launched.id)).json()) as Launch
    expect((await echoes(imani, said.id)).status).toBe(404)
  })
})

type Shown = Launch & { topEchoes: Array<Launch> }

describe("orbit echoes: in the Field", () => {
  test("each launch shows its two most-resonated echoes, ties to the oldest", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const june = await planet(app.client(), "june@b.co", "june")
    const launched = await launch(imani)
    const said = async (content: string) => {
      const e = (await (await echo(imani, launched.id, content)).json()) as Launch
      app.advance("1 minute")
      return e
    }
    await said("quiet")
    const loved = await said("loved")
    await said("also quiet")
    const liked = await said("liked")
    for (const c of [imani, june]) await c.fetch(`${ORBIT}/launches/${loved.id}/resonance`, { method: "POST" })
    await june.fetch(`${ORBIT}/launches/${liked.id}/resonance`, { method: "POST" })

    const [shown] = (await (await imani.fetch(`${ORBIT}/launches`)).json()) as Array<Shown>
    expect(shown?.echoes).toBe(4)
    expect(shown?.topEchoes.map((e) => e.content)).toEqual(["loved", "liked"])
    expect(shown?.topEchoes[0]).toMatchObject({ resonances: 2, resonatedByMe: true, topEchoes: [] })
  })

  test("with no resonances, the oldest echoes show; deleted ones never do", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    const first = (await (await echo(imani, launched.id, "first")).json()) as Launch
    app.advance("1 minute")
    await echo(imani, launched.id, "second")
    app.advance("1 minute")
    await echo(imani, launched.id, "third")
    await imani.fetch(`${ORBIT}/launches/${first.id}`, { method: "DELETE" })
    const [shown] = (await (await imani.fetch(`${ORBIT}/launches`)).json()) as Array<Shown>
    expect(shown?.topEchoes.map((e) => e.content)).toEqual(["second", "third"])
  })

  test("resonating a launch answers with its preview intact", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    await echo(imani, launched.id, "hello")
    const res = await imani.fetch(`${ORBIT}/launches/${launched.id}/resonance`, { method: "POST" })
    expect(((await res.json()) as Shown).topEchoes.map((e) => e.content)).toEqual(["hello"])
  })
})

type WithEchoers = Shown & { echoers: Array<{ handle: string; displayName: string }>; echoerCount: number }

describe("orbit echoes: who joined in", () => {
  test("a launch lists up to 3 planets who echoed it, latest first, each once, with the total", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    const people = []
    for (const handle of ["june", "theo", "mara", "ravi"]) people.push(await planet(app.client(), `${handle}@b.co`, handle))
    const [june, theo, mara, ravi] = people as [TestClient, TestClient, TestClient, TestClient]
    for (const [who, content] of [[june, "one"], [theo, "two"], [june, "three"], [mara, "four"], [ravi, "five"]] as const) {
      await echo(who, launched.id, content)
      app.advance("1 minute")
    }
    const [shown] = (await (await imani.fetch(`${ORBIT}/launches`)).json()) as Array<WithEchoers>
    expect(shown?.echoers.map((p) => p.handle)).toEqual(["ravi", "mara", "june"])
    expect(shown?.echoerCount).toBe(4)
  })

  test("a deleted echo no longer counts its planet as joining in", async () => {
    app = await makeTestApp()
    const imani = await planet(app)
    const launched = await launch(imani)
    const said = (await (await echo(imani, launched.id)).json()) as Launch
    await imani.fetch(`${ORBIT}/launches/${said.id}`, { method: "DELETE" })
    const [shown] = (await (await imani.fetch(`${ORBIT}/launches`)).json()) as Array<WithEchoers>
    expect(shown).toMatchObject({ echoers: [], echoerCount: 0 })
  })
})
