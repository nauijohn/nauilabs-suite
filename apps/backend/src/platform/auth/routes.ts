import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { UserResponse } from "../users/contracts/responses.ts"
import { EmailTaken, InvalidRefreshToken } from "./contracts/errors.ts"
import { SignupPayload } from "./contracts/requests.ts"
import { BasicLogin } from "./security.ts"

/**
 * Routes for /auth/... — the actions that create, renew and end a login.
 * Definitions only, so a typed client can import this file. Schemas and
 * errors: ./contracts/{requests,errors}.ts. The code that runs for each route: ./handlers.
 */

export class AuthGroup extends HttpApiGroup.make("platformAuth").add(
  /** Public: creates the user and logs them in. */
  HttpApiEndpoint.post("signup", "/auth/signup", {
    payload: SignupPayload,
    success: UserResponse.pipe(HttpApiSchema.status(201)),
    error: EmailTaken,
  }),
  /** Basic credentials in, cookies out. BasicLogin applies to this endpoint only. */
  HttpApiEndpoint.post("login", "/auth/login", { success: UserResponse }).middleware(BasicLogin),
  /** Reads the refresh cookie itself; rotates it and re-issues the access token. */
  HttpApiEndpoint.post("refresh", "/auth/refresh", {
    success: HttpApiSchema.NoContent,
    error: InvalidRefreshToken,
  }),
  /** Idempotent: revokes the refresh family if present, always clears cookies. */
  HttpApiEndpoint.post("logout", "/auth/logout", { success: HttpApiSchema.NoContent }),
) {}
