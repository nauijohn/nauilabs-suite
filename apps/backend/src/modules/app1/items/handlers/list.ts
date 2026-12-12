import { Effect } from "effect"
import { Items } from "../services/items.ts"

/** GET /items */
export const list = Effect.fn("app1.items.list")(function* () {
  return yield* (yield* Items).list
})
