import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../api.ts"
import { check } from "./check.ts"

/** Handler table for the routes in ../routes.ts. */
export const HealthHandlersLive = HttpApiBuilder.group(Api, "health", (handlers) => handlers.handle("check", check))
