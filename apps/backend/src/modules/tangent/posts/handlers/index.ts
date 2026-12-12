import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { create } from "./create.ts"
import { feed } from "./feed.ts"
import { get } from "./get.ts"
import { like } from "./like.ts"

/** Handler table for the routes in ../routes.ts. Posts is provided app-wide (app.ts appServices). */
export const PostsHandlersLive = HttpApiBuilder.group(Api, "tangentPosts", (handlers) =>
  handlers.handle("feed", feed).handle("get", get).handle("create", create).handle("like", like),
)
