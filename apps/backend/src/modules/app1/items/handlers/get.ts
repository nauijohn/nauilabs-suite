import { Effect, Option } from "effect"
import { ItemNotFound } from "../contracts/errors.ts"
import { Items } from "../services/items.ts"

/** GET /items/:id — None from the service becomes a typed 404. */
export const get = Effect.fn("app1.items.get")(function* ({ params }: { readonly params: { readonly id: string } }) {
  const item = yield* (yield* Items).findById(params.id)
  if (Option.isNone(item)) return yield* new ItemNotFound({ id: params.id })
  return item.value
})
