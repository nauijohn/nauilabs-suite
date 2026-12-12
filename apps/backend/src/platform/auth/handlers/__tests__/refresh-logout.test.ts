import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp } from "../../../../test/app.ts"
import { AUTH, logout, me, problemType, refresh, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

describe("refresh", () => {
  test("rotates both cookies and keeps the user logged in", async () => {
    app = await makeTestApp()
    await signup(app)
    const before = app.cookies()
    app.advance("1 second") // new iat so the JWT differs
    const res = await refresh(app)
    expect(res.status).toBe(204)
    const after = app.cookies()
    expect(after.access_token).not.toBe(before.access_token)
    expect(after.refresh_token).not.toBe(before.refresh_token)
    expect((await me(app)).status).toBe(200)
  })

  test("without a refresh cookie is 401 invalid-refresh-token", async () => {
    app = await makeTestApp()
    const res = await refresh(app)
    expect(res.status).toBe(401)
    expect(await problemType(res)).toEndWith("invalid-refresh-token")
  })

  test("replaying an old refresh token after the grace window revokes the family", async () => {
    app = await makeTestApp()
    await signup(app)
    const stolen = app.cookies().refresh_token!
    expect((await refresh(app)).status).toBe(204)
    app.advance("11 seconds")
    const attacker = app.client()
    attacker.setCookie("refresh_token", stolen, AUTH)
    expect((await refresh(attacker)).status).toBe(401)
    expect((await refresh(app)).status).toBe(401) // the victim's chain is cut too
  })

  test("a concurrent-tab replay within grace is 401 but does not clear cookies", async () => {
    app = await makeTestApp()
    await signup(app)
    const old = app.cookies().refresh_token!
    expect((await refresh(app)).status).toBe(204)
    app.advance("2 seconds")
    const res = await app.fetch(`${AUTH}/refresh`, { method: "POST", headers: { cookie: `refresh_token=${old}` } })
    expect(res.status).toBe(401)
    expect(res.headers.getSetCookie()).toEqual([]) // must not wipe the winner's fresh cookies
    expect((await refresh(app)).status).toBe(204)
  })

  test("expired access token: me 401 → refresh → me 200", async () => {
    app = await makeTestApp()
    await signup(app)
    app.advance("16 minutes")
    // the browser would have dropped the cookie at Max-Age; send the stale one anyway
    expect((await me(app)).status).toBe(401)
    expect((await refresh(app)).status).toBe(204)
    expect((await me(app)).status).toBe(200)
  })
})

describe("logout", () => {
  test("clears both cookies and kills the refresh family", async () => {
    app = await makeTestApp()
    await signup(app)
    const old = app.cookies().refresh_token!
    const res = await logout(app)
    expect(res.status).toBe(204)
    expect(app.cookies()).toEqual({})
    app.setCookie("refresh_token", old, AUTH)
    expect((await refresh(app)).status).toBe(401)
  })

  test("with no cookies is still 204", async () => {
    app = await makeTestApp()
    expect((await logout(app)).status).toBe(204)
  })
})
