import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { Unauthorized } from "../../../platform/auth/contracts/errors.ts"
import { Authentication } from "../../../platform/auth/security.ts"
import { HandleTaken, ProfileExists, ProfileNotFound } from "./contracts/errors.ts"
import { NewProfile } from "./contracts/requests.ts"
import { Profile } from "./contracts/responses.ts"

/** Public: anyone can look a planet up by handle. `/handle/` keeps handles from colliding with `/me`. */
export class ProfilesGroup extends HttpApiGroup.make("orbitProfiles").add(
  HttpApiEndpoint.get("byHandle", "/profiles/handle/:handle", {
    params: { handle: Schema.String },
    success: Profile,
    error: ProfileNotFound,
  }),
) {}

/** Your own planet: needs the access cookie. */
export class ProfileWritesGroup extends HttpApiGroup.make("orbitProfileWrites")
  .add(
    HttpApiEndpoint.get("me", "/profiles/me", { success: Profile, error: [ProfileNotFound, Unauthorized] }),
    HttpApiEndpoint.post("create", "/profiles/me", {
      payload: NewProfile,
      success: Profile.pipe(HttpApiSchema.status(201)),
      error: [HandleTaken, ProfileExists, Unauthorized],
    }),
  )
  .middleware(Authentication) {}
