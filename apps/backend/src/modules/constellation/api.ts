import { HttpApi } from "effect/http-api"
import { BoardsGroup } from "./boards/routes.ts"

/**
 * Constellation — boards that several people work on at once.
 *
 * Owns its own version prefix; the root `api.ts` adds /api, so routes resolve
 * to /api/constellation/v1/boards/... The live connection (a WebSocket) is a
 * plain route beside this API: see ./live/route.ts.
 */
export class ConstellationApi extends HttpApi.make("constellation").add(BoardsGroup).prefix("/constellation/v1") {}
