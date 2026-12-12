import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"

/** Typed 404: rendered as an RFC 9457 problem+json and documented in OpenAPI. */
export class ItemNotFound extends HttpApiError.Problem<ItemNotFound>()(
  "ItemNotFound",
  { type: "https://nauilabs.dev/problems/item-not-found", status: 404, title: "Item not found" },
  { id: Schema.String },
) {}
