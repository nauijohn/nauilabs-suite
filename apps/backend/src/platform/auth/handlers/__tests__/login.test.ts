import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp } from "../../../../test/app.ts"
import { AUTH, logout, me, problemType, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const basic = (email: string, password: string) => `Basic ${Buffer.from(`${email}:${password}`).toString("base64")}`
const login = (a: TestApp, authorization?: string) =>
  a.fetch(`${AUTH}/login`, { method: "POST", headers: authorization ? { authorization } : {} })

describe("login (Basic strategy)", () => {
  test("normalized email + password containing ':' logs in and sets both cookies", async () => {
    app = await makeTestApp()
    await signup(app, "Foo@Example.com", "pa:ss:word1")
    await logout(app)
    expect(app.cookies()).toEqual({})

    const res = await login(app, basic("foo@example.com", "pa:ss:word1"))
    expect(res.status).toBe(200)
    expect(((await res.json()) as { email: string }).email).toBe("foo@example.com")
    expect(Object.keys(app.cookies()).sort()).toEqual(["access_token", "refresh_token"])
    expect((await me(app)).status).toBe(200)
  })

  test("wrong password and unknown email give identical 401s without WWW-Authenticate", async () => {
    app = await makeTestApp()
    await signup(app, "a@b.co", "hunter2!!")
    const wrong = await login(app, basic("a@b.co", "nope-nope"))
    const unknown = await login(app, basic("ghost@b.co", "hunter2!!"))
    expect(wrong.status).toBe(401)
    expect(unknown.status).toBe(401)
    expect(wrong.headers.get("www-authenticate")).toBeNull()
    expect(unknown.headers.get("www-authenticate")).toBeNull()
    const [a, b] = [await wrong.json(), await unknown.json()]
    expect(a).toEqual(b)
    expect((a as { type: string }).type).toEndWith("invalid-credentials")
  })

  test("no Authorization header is 401", async () => {
    app = await makeTestApp()
    const res = await login(app)
    expect(res.status).toBe(401)
    expect(await problemType(res)).toEndWith("invalid-credentials")
  })
})
