import { Schema } from "effect"
import { HttpApi, HttpApiEndpoint, HttpApiError, HttpApiGroup } from "effect/http-api"

/**
 * TEMPLATE MODULE — copy this folder to add a new portfolio app.
 *
 * The contract knows only its own prefix (/app1); the root `api.ts` decides
 * where it is mounted (/api/v1), so the module can move without edits.
 */

export const Item = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
})
export type Item = typeof Item.Type

/** Typed 404: rendered as an RFC 9457 problem+json and documented in OpenAPI. */
export class ItemNotFound extends HttpApiError.Problem<ItemNotFound>()(
  "ItemNotFound",
  { type: "https://nauilabs.dev/problems/item-not-found", status: 404, title: "Item not found" },
  { id: Schema.String },
) {}

export class ItemsGroup extends HttpApiGroup.make("app1Items").add(
  HttpApiEndpoint.get("list", "/items", { success: Schema.Array(Item) }),
  HttpApiEndpoint.get("get", "/items/:id", {
    params: { id: Schema.String },
    success: Item,
    error: ItemNotFound,
  }),
) {}

export class App1Api extends HttpApi.make("app1").add(ItemsGroup).prefix("/app1") {}
