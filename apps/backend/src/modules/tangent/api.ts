import { HttpApi } from "effect/http-api"
import { PostsGroup } from "./posts/routes.ts"

/**
 * Tangent — the social app of the suite.
 *
 * Owns its own version prefix; the root `api.ts` adds /api, so routes resolve
 * to /api/tangent/v1/posts/...
 */
export class TangentApi extends HttpApi.make("tangent").add(PostsGroup).prefix("/tangent/v1") {}
