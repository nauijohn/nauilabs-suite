import type { TestClient } from "./app.ts"

export const json = (body: unknown, method = "POST"): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
})

export const AUTH = "/api/platform/v1/auth"

export const signup = (c: TestClient, email = "a@b.co", password = "hunter2!!") =>
  c.fetch(`${AUTH}/signup`, json({ email, password }))

export const refresh = (c: TestClient) => c.fetch(`${AUTH}/refresh`, { method: "POST" })
export const logout = (c: TestClient) => c.fetch(`${AUTH}/logout`, { method: "POST" })
export const USERS = "/api/platform/v1/users"
export const me = (c: TestClient) => c.fetch(`${USERS}/me`)

export const problemType = async (res: Response) => ((await res.json()) as { type: string }).type

export const ORBIT = "/api/orbit/v1"
export const createPlanet = (c: TestClient, handle = "imani", displayName = "Imani", bio?: string) =>
  c.fetch(`${ORBIT}/planets/me`, json(bio === undefined ? { handle, displayName } : { handle, displayName, bio }))

export const ZENITH = "/api/zenith/v1"

export const CONSTELLATION = "/api/constellation/v1"
