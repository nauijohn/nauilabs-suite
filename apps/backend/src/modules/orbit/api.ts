import { HttpApi } from "effect/http-api"
import { PostsGroup } from "./posts/routes.ts"

/**
 * Orbit — the social app of the suite.
 *
 * Owns its own version prefix; the root `api.ts` adds /api, so routes resolve
 * to /api/orbit/v1/posts/...
 */
export class OrbitApi extends HttpApi.make("orbit").add(PostsGroup).prefix("/orbit/v1") {}
