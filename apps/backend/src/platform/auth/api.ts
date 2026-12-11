import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { EmailTaken, InvalidRefreshToken, SignupPayload, Unauthorized, User } from "./schema.ts"
import { Authentication } from "./security.ts"

export * from "./schema.ts"

/** Public endpoints: no credentials required. */
export class AuthGroup extends HttpApiGroup.make("platformAuth").add(
  HttpApiEndpoint.post("signup", "/auth/signup", {
    payload: SignupPayload,
    success: User.pipe(HttpApiSchema.status(201)),
    error: EmailTaken,
  }),
  /** Reads the refresh cookie itself; rotates it and re-issues the access token. */
  HttpApiEndpoint.post("refresh", "/auth/refresh", {
    success: HttpApiSchema.NoContent,
    error: InvalidRefreshToken,
  }),
  /** Idempotent: revokes the refresh family if present, always clears cookies. */
  HttpApiEndpoint.post("logout", "/auth/logout", { success: HttpApiSchema.NoContent }),
) {}

/** Endpoints behind the access-token cookie. */
export class SessionGroup extends HttpApiGroup.make("platformSession")
  .add(HttpApiEndpoint.get("me", "/auth/me", { success: User, error: Unauthorized }))
  .middleware(Authentication) {}

