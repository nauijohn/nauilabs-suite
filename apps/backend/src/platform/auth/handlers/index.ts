import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../api.ts"
import { login } from "./login.ts"
import { logout } from "./logout.ts"
import { refresh } from "./refresh.ts"
import { signup } from "./signup.ts"

/** Handler table for the routes in ../routes.ts: one handler per file. */
export const AuthHandlersLive = HttpApiBuilder.group(Api, "platformAuth", (handlers) =>
  handlers.handle("signup", signup).handle("login", login).handle("refresh", refresh).handle("logout", logout),
)
