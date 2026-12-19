import { BunHttpServer } from "@effect/platform-bun"
import { Effect, Layer, ManagedRuntime } from "effect"
import { HttpRouter, HttpServer } from "effect/http"
import { ApiLive, appServices } from "../app.ts"
import { TestInfra } from "./app.ts"

/**
 * The app on a real port, for what an in-process handler can't do: WebSockets.
 * Uses the real clock, so keep these tests to what can't be tested otherwise.
 */
export interface LiveApp {
  readonly http: string
  readonly ws: string
  dispose(): Promise<void>
}

export const makeLiveApp = async (): Promise<LiveApp> => {
  let port = 0
  const address = Layer.effectDiscard(
    Effect.gen(function* () {
      const server = yield* HttpServer.HttpServer
      if ("port" in server.address) port = server.address.port
    }),
  )
  const app = Layer.mergeAll(HttpRouter.serve(ApiLive, { disableLogger: true }).pipe(Layer.provide(appServices(TestInfra))), address).pipe(
    Layer.provide(BunHttpServer.layer({ port: 0 })),
  )
  const runtime = ManagedRuntime.make(app as Layer.Layer<never, never, never>)
  await runtime.runPromise(Effect.void)
  return { http: `http://localhost:${port}`, ws: `ws://localhost:${port}`, dispose: () => runtime.dispose() }
}

/** A signed-up user talking to a live app: `fetch` with their cookies, and the cookie header for a WebSocket. */
export const liveUser = async (app: LiveApp, email: string) => {
  const signup = await fetch(`${app.http}/api/platform/v1/auth/signup`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: "hunter2!!" }),
  })
  const cookie = signup.headers
    .getSetCookie()
    .map((header) => header.split(";")[0])
    .join("; ")
  return {
    cookie,
    fetch: (path: string, init: RequestInit = {}) =>
      fetch(`${app.http}${path}`, { ...init, headers: { ...(init.headers as Record<string, string> | undefined), cookie } }),
  }
}
