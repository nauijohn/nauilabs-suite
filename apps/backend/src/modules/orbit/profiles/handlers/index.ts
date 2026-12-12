import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { byHandle } from "./by-handle.ts"
import { create } from "./create.ts"
import { me } from "./me.ts"

/** Handler tables for ../routes.ts. Profiles is provided app-wide (app.ts appServices). */
export const ProfilesHandlersLive = HttpApiBuilder.group(Api, "orbitProfiles", (handlers) =>
  handlers.handle("byHandle", byHandle),
)

export const ProfileWritesHandlersLive = HttpApiBuilder.group(Api, "orbitProfileWrites", (handlers) =>
  handlers.handle("me", me).handle("create", create),
)
