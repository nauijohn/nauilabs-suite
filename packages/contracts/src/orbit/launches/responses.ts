import { Schema } from "effect"

export const Launch = Schema.Struct({
  id: Schema.String,
  planetId: Schema.String,
  content: Schema.String,
  /** How many people resonated with it. */
  resonances: Schema.Number,
  /** Whether the person asking resonated with it; always false when signed out. */
  resonatedByMe: Schema.Boolean,
  /** How the author is shown. */
  planet: Schema.Struct({ handle: Schema.String, displayName: Schema.String }),
  /** ISO-8601 timestamp. */
  createdAt: Schema.String,
})
export type Launch = typeof Launch.Type
