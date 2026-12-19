import { HttpApi } from "effect/http-api"
import { BookingsGroup } from "./bookings/routes.ts"
import { StaysGroup } from "./stays/routes.ts"

/**
 * Zenith — dark-sky stays you can book.
 *
 * Owns its own version prefix; the root `api.ts` adds /api, so routes resolve
 * to /api/zenith/v1/stays/...
 */
export class ZenithApi extends HttpApi.make("zenith").add(StaysGroup).add(BookingsGroup).prefix("/zenith/v1") {}
