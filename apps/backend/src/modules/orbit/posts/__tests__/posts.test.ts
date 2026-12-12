import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp, type TestClient } from "../../../../test/app.ts"
import { createProfile, json, ORBIT, problemType, refresh, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"
type Post = { id: string; authorId: string; content: string; likes: number; likedByMe: boolean; author: { handle: string; displayName: string } }

const launch = async (c: TestClient, content = "First light") =>
  (await (await c.fetch(`${ORBIT}/posts`, json({ content }))).json()) as Post
const field = async (c: TestClient, query = "") => (await (await c.fetch(`${ORBIT}/posts${query}`)).json()) as Array<Post>
const like = (c: TestClient, id: string) => c.fetch(`${ORBIT}/posts/${id}/like`, { method: "POST" })
const unlike = (c: TestClient, id: string) => c.fetch(`${ORBIT}/posts/${id}/like`, { method: "DELETE" })
const remove = (c: TestClient, id: string) => c.fetch(`${ORBIT}/posts/${id}`, { method: "DELETE" })

/** A signed-up user with a planet. */
const planet = async (c: TestClient, email = "a@b.co", handle = "imani") => {
  const user = (await (await signup(c, email)).json()) as { id: string }
  await createProfile(c, handle, handle === "imani" ? "Imani" : handle)
  return user
}

describe("orbit posts: reading", () => {
  test("the Field is public and starts empty", async () => {
    app = await makeTestApp()
    const res = await app.fetch(`${ORBIT}/posts`)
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
    expect((await app.fetch(`${ORBIT}/posts?window=2d`)).status).toBe(400)
  })
})

describe("orbit posts: writing", () => {
  test("writing needs a session", async () => {
    app = await makeTestApp()
    expect((await app.fetch(`${ORBIT}/posts`, json({ content: "hi" }))).status).toBe(401)
    expect((await like(app, "x")).status).toBe(401)
    expect((await unlike(app, "x")).status).toBe(401)
    expect((await remove(app, "x")).status).toBe(401)
  })

  test("writing needs a planet", async () => {
    app = await makeTestApp()
    const author = app.client()
    const post = (await planet(author), await launch(author))
    await signup(app, "noplanet@b.co")
    const create = await app.fetch(`${ORBIT}/posts`, json({ content: "hi" }))
    expect(create.status).toBe(403)
    expect(await problemType(create)).toBe(`${PROBLEM}profile-required`)
    const liked = await like(app, post.id)
    expect(liked.status).toBe(403)
    expect(await problemType(liked)).toBe(`${PROBLEM}profile-required`)
  })

  test("the signed-in user is the author, whatever the body says", async () => {
    app = await makeTestApp()
    const user = await planet(app)
    const res = await app.fetch(`${ORBIT}/posts`, json({ content: "First light", authorId: "someone-else" }))
    expect(res.status).toBe(201)
    expect(await res.json()).toMatchObject({
      authorId: user.id,
      content: "First light",
      likes: 0,
      likedByMe: false,
      author: { handle: "imani", displayName: "Imani" },
    })
  })
})

describe("orbit posts: resonating", () => {
  test("resonating twice counts once", async () => {
    app = await makeTestApp()
    await planet(app)
    const post = await launch(app)
    await like(app, post.id)
    const res = await like(app, post.id)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ likes: 1, likedByMe: true })
  })

  test("taking it back", async () => {
    app = await makeTestApp()
    await planet(app)
    const post = await launch(app)
    await like(app, post.id)
    expect(await (await unlike(app, post.id)).json()).toMatchObject({ likes: 0, likedByMe: false })
    expect(await (await unlike(app, post.id)).json()).toMatchObject({ likes: 0, likedByMe: false })
  })

  test("likedByMe is per viewer", async () => {
    app = await makeTestApp()
    await planet(app)
    const post = await launch(app)
    await like(app, post.id)
    const other = app.client()
    await planet(other, "b@b.co", "june")
    expect(await (await other.fetch(`${ORBIT}/posts/${post.id}`)).json()).toMatchObject({ likes: 1, likedByMe: false })
    expect((await field(app))[0]).toMatchObject({ likes: 1, likedByMe: true })
  })
})

describe("orbit posts: reading with a bad session", () => {
  test("a garbage access cookie still reads", async () => {
    app = await makeTestApp()
    app.setCookie("access_token", "nope")
    expect((await app.fetch(`${ORBIT}/posts`)).status).toBe(200)
  })

  test("an expired session still reads, as a visitor", async () => {
    app = await makeTestApp()
    await planet(app)
    const post = await launch(app)
    await like(app, post.id)
    app.advance("1 hour")
    const res = await app.fetch(`${ORBIT}/posts`)
    expect(res.status).toBe(200)
    expect(((await res.json()) as Array<Post>)[0]).toMatchObject({ likes: 1, likedByMe: false })
  })

  test("a rejected access cookie is flagged, so the web app can refresh and read again", async () => {
    app = await makeTestApp()
    await planet(app)
    app.advance("1 hour")
    const res = await app.fetch(`${ORBIT}/posts`)
    expect(res.status).toBe(200)
    expect(res.headers.get("x-access-expired")).toBe("1")
  })

  test("no cookie and a valid cookie are not flagged", async () => {
    app = await makeTestApp()
    expect((await app.fetch(`${ORBIT}/posts`)).headers.get("x-access-expired")).toBeNull()
    await planet(app)
    expect((await app.fetch(`${ORBIT}/posts`)).headers.get("x-access-expired")).toBeNull()
  })
})

describe("orbit posts: deleting", () => {
  test("only the author can delete", async () => {
    app = await makeTestApp()
    await planet(app)
    const post = await launch(app)
    const other = app.client()
    await planet(other, "b@b.co", "june")
    const res = await remove(other, post.id)
    expect(res.status).toBe(403)
    expect(await problemType(res)).toBe(`${PROBLEM}not-your-post`)
  })

  test("a deleted post is gone", async () => {
    app = await makeTestApp()
    await planet(app)
    const post = await launch(app)
    expect((await remove(app, post.id)).status).toBe(204)
    expect(await field(app)).toEqual([])
    for (const res of [await app.fetch(`${ORBIT}/posts/${post.id}`), await like(app, post.id), await unlike(app, post.id), await remove(app, post.id)]) {
      expect(res.status).toBe(404)
      expect(await problemType(res)).toBe(`${PROBLEM}post-not-found`)
    }
  })
})
