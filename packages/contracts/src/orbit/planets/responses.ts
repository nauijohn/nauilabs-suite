import { Schema } from "effect"

/** A planet: someone's place in Orbit, with how many satellites they have and how many planets they orbit. */
export const Planet = Schema.Struct({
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
  /** Whether the person asking orbits them. False when signed out, and on your own planet. */
  orbitedByMe: Schema.Boolean,
  /** Whether they orbit the person asking. False when signed out, and on your own planet. */
  orbitsMe: Schema.Boolean,
})
export type Planet = typeof Planet.Type
