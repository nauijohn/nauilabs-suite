import { HttpApi } from "effect/http-api"
import { PostsGroup, PostWritesGroup } from "./posts/routes.ts"
import { ProfilesGroup, ProfileWritesGroup } from "./profiles/routes.ts"

/**
 * Orbit — the social app of the suite.
 *
 * Owns its own version prefix; the root `api.ts` adds /api, so routes resolve
 * to /api/orbit/v1/posts/...
 */
export class OrbitApi extends HttpApi.make("orbit").add(PostsGroup).add(PostWritesGroup).add(ProfilesGroup).add(ProfileWritesGroup).prefix("/orbit/v1") {}
