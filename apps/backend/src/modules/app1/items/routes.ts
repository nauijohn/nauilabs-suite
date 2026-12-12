import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api"
import { ItemNotFound } from "./contracts/errors.ts"
import { Item } from "./contracts/responses.ts"

/** Routes for /items. Handlers: ./handlers. */
export class ItemsGroup extends HttpApiGroup.make("app1Items").add(
  HttpApiEndpoint.get("list", "/items", { success: Schema.Array(Item) }),
  HttpApiEndpoint.get("get", "/items/:id", {
    params: { id: Schema.String },
    success: Item,
    error: ItemNotFound,
  }),
) {}
