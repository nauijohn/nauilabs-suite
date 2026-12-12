import { HttpApi } from "effect/http-api"
import { AuthGroup } from "./auth/routes.ts"
import { UsersGroup } from "./users/routes.ts"

/** Suite-wide identity, one group per resource. Mounted by the root api.ts at /api/platform/v1. */
export class PlatformApi extends HttpApi.make("platform").add(AuthGroup).add(UsersGroup).prefix("/platform/v1") {}
