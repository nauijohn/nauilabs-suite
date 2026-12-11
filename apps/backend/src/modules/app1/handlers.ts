import { Effect, Layer, Option } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../api.ts"
import { ItemNotFound } from "./api.ts"
import { Items } from "./items.ts"

export const App1Live = HttpApiBuilder.group(Api, "app1Items", (handlers) =>
  Effect.gen(function* () {
    const items = yield* Items
    return handlers
      .handle("list", () => items.list)
      .handle("get", ({ params }) =>
        items.findById(params.id).pipe(
          Effect.flatMap(
            Option.match({
              onNone: () => Effect.fail(new ItemNotFound({ id: params.id })),
              onSome: Effect.succeed,
            }),
          ),
        ),
      )
  }),
).pipe(Layer.provide(Items.layerMemory))
