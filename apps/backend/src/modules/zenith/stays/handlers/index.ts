import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { bookedNights } from "./booked-nights.ts"
import { get } from "./get.ts"
import { list } from "./list.ts"

/** Handler table for the routes in ../routes.ts. Stays is provided app-wide (app.ts appServices). */
export const StaysHandlersLive = HttpApiBuilder.group(Api, "zenithStays", (handlers) =>
  handlers.handle("list", list).handle("get", get).handle("bookedNights", bookedNights),
)
