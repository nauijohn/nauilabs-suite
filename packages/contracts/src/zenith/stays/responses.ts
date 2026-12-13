import { Schema } from "effect"

/** What the shelter is. Drives how the stay is drawn. */
export const StayKind = Schema.Literals(["cabin", "dome", "tent", "observatory"])
export type StayKind = typeof StayKind.Type

/** What the horizon looks like. Drives how the stay is drawn. */
export const Terrain = Schema.Literals(["alpine", "desert", "forest", "coast", "plains"])
export type Terrain = typeof Terrain.Type

/** A place to stay, picked for its night sky. */
export const Stay = Schema.Struct({
  id: Schema.String,
  /** The stay's address in URLs: lowercase words joined by dashes. */
  slug: Schema.String,
  name: Schema.String,
  kind: StayKind,
  terrain: Terrain,
  /** Where it is, as people say it: "Warrumbungle, New South Wales". */
  region: Schema.String,
  country: Schema.String,
  /** One line for cards. */
  summary: Schema.String,
  description: Schema.String,
  /** The Bortle sky-darkness class, 1 (darkest) to 9 (inner city). */
  bortle: Schema.Number,
  maxGuests: Schema.Number,
  bedrooms: Schema.Number,
  beds: Schema.Number,
  amenities: Schema.Array(Schema.String),
  /** Money is whole cents in `currency`. */
  nightlyCents: Schema.Number,
  cleaningCents: Schema.Number,
  currency: Schema.String,
  latitude: Schema.Number,
  longitude: Schema.Number,
})
export type Stay = typeof Stay.Type
