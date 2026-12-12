import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp } from "../../../../test/app.ts"

let app: TestApp
afterEach(() => app?.dispose())

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
})
const signup = (a: TestApp | ReturnType<TestApp["client"]>, email = "a@b.co", password = "hunter2!!") =>
  a.fetch("/api/platform/v1/auth/signup", json({ email, password }))

describe("signup + me", () => {
  test("signup returns the public user and sets both auth cookies", async () => {
    app = await makeTestApp()
    const res = await signup(app)
    expect(res.status).toBe(201)
    const body = (await res.json()) as Record<string, unknown>
    expect(body).toMatchObject({ email: "a@b.co", emailVerifiedAt: null })
    expect(Object.keys(body).sort()).toEqual(["createdAt", "email", "emailVerifiedAt", "id"])
    for (const k of ["password", "passwordHash", "accessToken", "refreshToken"]) expect(body).not.toHaveProperty(k)

    const cookies = res.headers.getSetCookie()
    const access = cookies.find((c) => c.startsWith("access_token="))!
    const refresh = cookies.find((c) => c.startsWith("refresh_token="))!
    expect(access).toContain("Path=/api;")
    expect(access).toContain("HttpOnly")
    expect(access).toMatch(/SameSite=Lax/i)
    expect(access).toContain("Max-Age=900")
    expect(refresh).toContain("Path=/api/platform/v1/auth")
    expect(refresh).toContain("HttpOnly")
    expect(refresh).toMatch(/SameSite=Strict/i)
    expect(app.cookies().access_token!.split(".")).toHaveLength(3)
    expect(app.cookies().refresh_token).toMatch(/^[A-Za-z0-9_-]{43}$/)
  })

  test("me returns the signed-up user", async () => {
    app = await makeTestApp()
    await signup(app)
    const me = await app.fetch("/api/platform/v1/users/me")
    expect(me.status).toBe(200)
    expect(((await me.json()) as { email: string }).email).toBe("a@b.co")
  })

  test("email is trimmed/lowercased; duplicates are 409", async () => {
    app = await makeTestApp()
    const res = await signup(app, "  Foo@Example.COM ")
    expect(res.status).toBe(201)
    expect(((await res.json()) as { email: string }).email).toBe("foo@example.com")
    const dup = await signup(app.client(), "FOO@example.com")
    expect(dup.status).toBe(409)
    expect(((await dup.json()) as { type: string }).type).toEndWith("email-taken")
  })

  test("password length bounds: 7 and 129 are 400, 128 is 201", async () => {
    app = await makeTestApp()
    expect((await signup(app.client(), "s@x.co", "1234567")).status).toBe(400)
    expect((await signup(app.client(), "l@x.co", "a".repeat(129))).status).toBe(400)
    expect((await signup(app.client(), "m@x.co", "a".repeat(128))).status).toBe(201)
  })

  test("invalid email is 400", async () => {
    app = await makeTestApp()
    expect((await signup(app, "not-an-email")).status).toBe(400)
  })

  test("me without or with a garbage access cookie is 401, no WWW-Authenticate", async () => {
    app = await makeTestApp()
    const none = await app.fetch("/api/platform/v1/users/me")
    expect(none.status).toBe(401)
    expect(none.headers.get("www-authenticate")).toBeNull()
    const garbage = await app.fetch("/api/platform/v1/users/me", { headers: { cookie: "access_token=garbage" } })
    expect(garbage.status).toBe(401)
  })
})
