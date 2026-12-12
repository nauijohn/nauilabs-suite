import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../api.ts"
import { me } from "./me.ts"

/** Handler table for the routes in ../routes.ts. */
export const UsersHandlersLive = HttpApiBuilder.group(Api, "platformUsers", (handlers) => handlers.handle("me", me))
