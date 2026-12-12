import { Schema } from "effect"

export const Launch = Schema.Struct({
  id: Schema.String,
  planetId: Schema.String,
  /** On an echo, the launch it answers; null on a launch. */
  parentId: Schema.NullOr(Schema.String),
  content: Schema.String,
  /** How many people resonated with it. */
  resonances: Schema.Number,
  /** Whether the person asking resonated with it; always false when signed out. */
  resonatedByMe: Schema.Boolean,
  /** How many echoes it has (deleted ones don't count). */
  echoes: Schema.Number,
  /** How the planet that launched it is shown. */
  planet: Schema.Struct({ handle: Schema.String, displayName: Schema.String }),
  /** ISO-8601 timestamp. */
  createdAt: Schema.String,
})
export type Launch = typeof Launch.Type
