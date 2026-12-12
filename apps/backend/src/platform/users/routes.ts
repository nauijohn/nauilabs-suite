import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api"
import { Unauthorized } from "../auth/contracts/errors.ts"
import { Authentication } from "../auth/security.ts"
import { UserResponse } from "./contracts/responses.ts"

/** Routes for /users/... — the user record itself. All require the access cookie. Handlers: ./handlers. */
export class UsersGroup extends HttpApiGroup.make("platformUsers")
  .add(HttpApiEndpoint.get("me", "/users/me", { success: UserResponse, error: Unauthorized }))
  .middleware(Authentication) {}
