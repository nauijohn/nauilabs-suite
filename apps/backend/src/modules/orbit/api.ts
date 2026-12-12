import { HttpApi } from "effect/http-api"
import { PostsGroup, PostWritesGroup } from "./posts/routes.ts"

/**
 * Orbit — the social app of the suite.
 *
 * Owns its own version prefix; the root `api.ts` adds /api, so routes resolve
 * to /api/orbit/v1/posts/...
 */
export class OrbitApi extends HttpApi.make("orbit").add(PostsGroup).add(PostWritesGroup).prefix("/orbit/v1") {}
