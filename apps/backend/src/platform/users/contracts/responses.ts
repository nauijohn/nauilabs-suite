import { User } from "../models/user.ts"

/** The public user, derived from the model's JSON variant (no passwordHash). Client-safe. */
export const UserResponse = User.json
export type UserResponse = typeof UserResponse.Type
