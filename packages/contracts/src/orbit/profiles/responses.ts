import { Schema } from "effect"

/** A planet: someone's Orbit profile, with how many satellites they have and how many planets they orbit. */
export const Profile = Schema.Struct({
  userId: Schema.String,
  /** Always lowercase. Shown with a leading @. */
  handle: Schema.String,
  displayName: Schema.String,
  bio: Schema.NullOr(Schema.String),
  /** ISO-8601 timestamp: when they joined Orbit. */
  createdAt: Schema.String,
  /** Followers. */
  satellites: Schema.Number,
  /** Planets they follow. */
  orbiting: Schema.Number,
})
export type Profile = typeof Profile.Type
