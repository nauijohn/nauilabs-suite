import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp } from "../../../../test/app.ts"
import { createProfile, ORBIT, problemType, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"

describe("orbit profiles", () => {
  test("me is 404 profile-not-found before set-up", async () => {
    app = await makeTestApp()
    await signup(app)
    const res = await app.fetch(`${ORBIT}/profiles/me`)
    expect(res.status).toBe(404)
    expect(await problemType(res)).toBe(`${PROBLEM}profile-not-found`)
  })

  test("creating a profile returns it with zero counts", async () => {
    app = await makeTestApp()
    const user = (await (await signup(app)).json()) as { id: string }
    const res = await createProfile(app)
    expect(res.status).toBe(201)
    expect(await res.json()).toMatchObject({
      userId: user.id,
      handle: "imani",
      displayName: "Imani",
      bio: null,
      satellites: 0,
      orbiting: 0,
    })
    expect((await app.fetch(`${ORBIT}/profiles/me`)).status).toBe(200)
  })

  test("handles are stored lowercase", async () => {
    app = await makeTestApp()
    await signup(app)
    expect(await (await createProfile(app, "Imani_2")).json()).toMatchObject({ handle: "imani_2" })
    const found = await app.fetch(`${ORBIT}/profiles/handle/IMANI_2`)
    expect(found.status).toBe(200)
    expect(await found.json()).toMatchObject({ handle: "imani_2" })
  })

  test("a handle taken in another case is 409 handle-taken", async () => {
    app = await makeTestApp()
    await signup(app)
    await createProfile(app, "imani")
    const other = app.client()
    await signup(other, "other@b.co")
    const res = await createProfile(other, "IMANI")
    expect(res.status).toBe(409)
    expect(await problemType(res)).toBe(`${PROBLEM}handle-taken`)
  })

  test("a second create is 409 profile-exists", async () => {
    app = await makeTestApp()
    await signup(app)
    await createProfile(app, "imani")
    const res = await createProfile(app, "imani_again")
    expect(res.status).toBe(409)
    expect(await problemType(res)).toBe(`${PROBLEM}profile-exists`)
  })

  test("bad input is 400", async () => {
    app = await makeTestApp()
    await signup(app)
    for (const [handle, name, bio] of [
      ["ab", "Imani", undefined],
      ["has space", "Imani", undefined],
      ["imani", "x".repeat(51), undefined],
      ["imani", "Imani", "x".repeat(161)],
      ["imani", "   ", undefined],
    ] as const) {
      expect((await createProfile(app, handle, name, bio)).status).toBe(400)
    }
  })

  test("set-up needs a session", async () => {
    app = await makeTestApp()
    expect((await createProfile(app)).status).toBe(401)
  })

  test('"me" can never be a handle, so it can\'t shadow /profiles/me', async () => {
    app = await makeTestApp()
    await signup(app)
    expect((await createProfile(app, "me", "Me Myself")).status).toBe(400)
  })

  test("an unknown handle is 404 profile-not-found", async () => {
    app = await makeTestApp()
    const res = await app.fetch(`${ORBIT}/profiles/handle/nobody`)
    expect(res.status).toBe(404)
    expect(await problemType(res)).toBe(`${PROBLEM}profile-not-found`)
  })
})
