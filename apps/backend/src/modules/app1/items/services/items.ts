import { Context, Effect, Layer, Option } from "effect"
import type { Item } from "../contracts/responses.ts"

/**
 * Business logic lives in a service, not in the HTTP handlers. Handlers only
 * translate HTTP <-> domain, so this can later be backed by a real database
 * by swapping the layer, without touching the routes.
 */
export class Items extends Context.Service<
  Items,
  {
    readonly list: Effect.Effect<ReadonlyArray<Item>>
    readonly findById: (id: string) => Effect.Effect<Option.Option<Item>>
  }
>()("app1/Items") {
  /** In-memory implementation — replace with a DB-backed layer later. */
  static readonly layerMemory = Layer.sync(Items, () => {
    const store = new Map<string, Item>([
      ["1", { id: "1", name: "First item" }],
      ["2", { id: "2", name: "Second item" }],
    ])
    return Items.of({
      list: Effect.sync(() => [...store.values()]),
      findById: (id) => Effect.sync(() => Option.fromNullishOr(store.get(id))),
    })
  })
}
