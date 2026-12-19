import { Duration, Layer } from "effect"
import { HttpRouter } from "effect/http"
import { ApiLive, appServices } from "../app.ts"
import { AccessTokens } from "../platform/auth/services/jwt.ts"
import { Password } from "../platform/auth/services/password.ts"
import { AppConfig } from "../platform/config.ts"
import { makeTestTime } from "./clock.ts"
import { ConstellationDbTest, DbTest, OrbitDbTest, ZenithDbTest } from "./db.ts"

/** Test infrastructure: fresh in-memory DB, fixed JWT secret, fast hashing. Later tasks add services here. */
export const TestInfra = Layer.mergeAll(DbTest, OrbitDbTest, ZenithDbTest, ConstellationDbTest, AccessTokens.layerTest(), Password.layerTest, AppConfig.layerTest())

/** The full app wired with test services (no clock; makeTestApp adds a controllable one). */
export const AppTestLayer = ApiLive.pipe(Layer.provide(appServices(TestInfra)))

type StoredCookie = { value: string; path: string }

/** One "browser": a cookie jar that honours cookie Path scoping. */
export interface TestClient {
  fetch(path: string, init?: RequestInit): Promise<Response>
  /** Cookies currently stored, by name (ignores path). */
  cookies(): Record<string, string>
  /** Store a cookie by hand, e.g. to replay an old token. */
  setCookie(name: string, value: string, path?: string): void
}

export interface TestApp extends TestClient {
  /** A fresh, independent cookie jar against the same app instance. */
  client(): TestClient
  /** Moves the app's clock forward (token expiry, rate-limit windows). */
  advance(d: Duration.Input): void
  dispose(): Promise<void>
}

const parseSetCookie = (header: string): { name: string; value: string; path: string; expired: boolean } => {
  const [pair = "", ...attrs] = header.split(";").map((s) => s.trim())
  const eq = pair.indexOf("=")
  const name = pair.slice(0, eq)
  const value = pair.slice(eq + 1)
  let path = "/"
  let expired = value === ""
  for (const attr of attrs) {
    const [k = "", v = ""] = attr.split("=")
    const key = k.toLowerCase()
    if (key === "path") path = v
    if (key === "max-age" && Number(v) <= 0) expired = true
    if (key === "expires" && Date.parse(v) <= Date.now()) expired = true
  }
  return { name, value, path, expired }
}

const pathMatches = (cookiePath: string, requestPath: string) =>
  requestPath === cookiePath || requestPath.startsWith(cookiePath.endsWith("/") ? cookiePath : cookiePath + "/")

const makeClient = (handler: (req: Request) => Promise<Response>): TestClient => {
  const jar = new Map<string, StoredCookie>()
  return {
    async fetch(path, init = {}) {
      const headers = new Headers(init.headers)
      if (!headers.has("cookie")) {
        const pathname = path.split("?")[0]!
        const sendable = [...jar].filter(([, c]) => pathMatches(c.path, pathname))
        if (sendable.length > 0) headers.set("cookie", sendable.map(([n, c]) => `${n}=${c.value}`).join("; "))
      }
      const res = await handler(new Request(`http://localhost${path}`, { ...init, headers }))
      for (const header of res.headers.getSetCookie()) {
        const c = parseSetCookie(header)
        if (c.expired) jar.delete(c.name)
        else jar.set(c.name, { value: c.value, path: c.path })
      }
      return res
    },
    cookies: () => Object.fromEntries([...jar].map(([n, c]) => [n, c.value])),
    setCookie: (name, value, path = "/") => void jar.set(name, { value, path }),
  }
}

/** Builds the full HTTP app in-process (no socket) with a cookie-jar `fetch`. */
export const makeTestApp = async (layer: Layer.Layer<never, never, never> = AppTestLayer as never): Promise<TestApp> => {
  const time = makeTestTime()
  const web = HttpRouter.toWebHandler(Layer.provideMerge(layer, time.layer) as never, { disableLogger: true })
  const handler = (req: Request) => (web.handler as (r: Request) => Promise<Response>)(req)
  const main = makeClient(handler)
  return { ...main, client: () => makeClient(handler), advance: time.advance, dispose: web.dispose }
}
