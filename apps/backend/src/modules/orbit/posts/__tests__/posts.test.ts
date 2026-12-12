import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp } from "../../../../test/app.ts"

let app: TestApp
afterEach(() => app?.dispose())

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
})
const signup = (a: TestApp) =>
  a.fetch("/api/platform/v1/auth/signup", json({ email: "poster@b.co", password: "hunter2!!" }))

describe("orbit posts", () => {
  test("anyone can read the feed", async () => {
    app = await makeTestApp()
    const res = await app.fetch("/api/orbit/v1/posts")
    expect(res.status).toBe(200)
    expect(Array.isArray(await res.json())).toBe(true)
  })

  test("posting and liking need a session", async () => {
    app = await makeTestApp()
    expect((await app.fetch("/api/orbit/v1/posts", json({ content: "hi" }))).status).toBe(401)
    const [first] = (await (await app.fetch("/api/orbit/v1/posts")).json()) as Array<{ id: string }>
    expect((await app.fetch(`/api/orbit/v1/posts/${first!.id}/like`, { method: "POST" })).status).toBe(401)
  })

  test("the signed-in user is the author, whatever the body says", async () => {
    app = await makeTestApp()
    const user = (await (await signup(app)).json()) as { id: string }
    const res = await app.fetch("/api/orbit/v1/posts", json({ content: "First light", authorId: "someone-else" }))
    expect(res.status).toBe(201)
    expect(await res.json()).toMatchObject({ authorId: user.id, content: "First light", likes: 0 })
  })

  test("a signed-in like counts", async () => {
    app = await makeTestApp()
    await signup(app)
    const post = (await (await app.fetch("/api/orbit/v1/posts", json({ content: "Like me" }))).json()) as { id: string }
    const res = await app.fetch(`/api/orbit/v1/posts/${post.id}/like`, { method: "POST" })
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ id: post.id, likes: 1 })
  })
})
