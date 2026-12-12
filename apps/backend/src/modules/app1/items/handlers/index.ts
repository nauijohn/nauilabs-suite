import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { get } from "./get.ts"
import { list } from "./list.ts"

/** Handler table for the routes in ../routes.ts. Items is provided app-wide (app.ts appServices). */
export const ItemsHandlersLive = HttpApiBuilder.group(Api, "app1Items", (handlers) =>
  handlers.handle("list", list).handle("get", get),
)
