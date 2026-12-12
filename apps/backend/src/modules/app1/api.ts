import { HttpApi } from "effect/http-api"
import { ItemsGroup } from "./items/routes.ts"

/**
 * TEMPLATE APP — copy this folder to add a new portfolio app.
 *
 * Layout per resource (see items/): contracts/{requests,responses,errors}.ts,
 * routes.ts (groups only), handlers/ (one per file + index.ts), services/.
 *
 * The app owns its prefix and version (/app1/v1); the root `api.ts` mounts it
 * under /api, so each app versions independently.
 */
export class App1Api extends HttpApi.make("app1").add(ItemsGroup).prefix("/app1/v1") {}
