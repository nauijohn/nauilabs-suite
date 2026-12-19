import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp } from "../test/app.ts"

let app: TestApp
afterEach(() => app?.dispose())

describe("URL layout", () => {
  test("apps are mounted per-app versioned", async () => {
    app = await makeTestApp()
    expect((await app.fetch("/api/app1/v1/items")).status).toBe(200)
    expect((await app.fetch("/api/orbit/v1/launches")).status).toBe(200)
    expect((await app.fetch("/health")).status).toBe(200)
    expect((await app.fetch("/api/v1/app1/items")).status).toBe(404)
  })
})
