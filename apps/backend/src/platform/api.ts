import { HttpApi } from "effect/http-api"
import { AuthGroup, SessionGroup } from "./auth/api.ts"

/** Suite-wide identity. Mounted by the root api.ts at /api/platform/v1. */
export class PlatformApi extends HttpApi.make("platform").add(AuthGroup).add(SessionGroup).prefix("/platform/v1") {}
