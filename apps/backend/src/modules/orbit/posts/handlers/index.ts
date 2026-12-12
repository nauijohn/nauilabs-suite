import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { create } from "./create.ts"
import { feed } from "./feed.ts"
import { get } from "./get.ts"
import { like } from "./like.ts"
import { remove } from "./remove.ts"
import { unlike } from "./unlike.ts"

/** Handler tables for the routes in ../routes.ts. Posts is provided app-wide (app.ts appServices). */
export const PostsHandlersLive = HttpApiBuilder.group(Api, "orbitPosts", (handlers) =>
  handlers.handle("feed", feed).handle("get", get),
)

export const PostWritesHandlersLive = HttpApiBuilder.group(Api, "orbitPostWrites", (handlers) =>
  handlers.handle("create", create).handle("like", like).handle("unlike", unlike).handle("remove", remove),
)
