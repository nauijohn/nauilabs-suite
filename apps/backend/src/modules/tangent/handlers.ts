import { Effect, Layer, Option } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../api.ts"
import { PostNotFound } from "./api.ts"
import { Posts } from "./posts.ts"

/** Option.None from the service -> typed 404 problem. */
const orNotFound =
  (id: string) =>
  <A>(self: Effect.Effect<Option.Option<A>>): Effect.Effect<A, PostNotFound> =>
    Effect.flatMap(self, (o) =>
      Option.isSome(o) ? Effect.succeed(o.value) : Effect.fail(new PostNotFound({ id })),
    )

export const TangentLive = HttpApiBuilder.group(Api, "tangentPosts", (handlers) =>
  Effect.gen(function* () {
    const posts = yield* Posts
    return handlers
      .handle("feed", () => posts.feed)
      .handle("get", ({ params }) => posts.findById(params.id).pipe(orNotFound(params.id)))
      .handle("create", ({ payload }) => posts.create(payload))
      .handle("like", ({ params }) => posts.like(params.id).pipe(orNotFound(params.id)))
  }),
).pipe(Layer.provide(Posts.layerMemory))
