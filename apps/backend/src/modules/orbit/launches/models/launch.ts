import { Schema } from "effect"
import { Model } from "effect/schema"

/**
 * A row of `launches` in the Orbit database. One table holds launches, echoes and
 * ripples (`parentId`, with `rootId` the top of the thread) and drifts
 * (`driftedFromId`). API responses use `Launch` from the contracts, which adds
 * the author's name and resonance counts.
 */
export const LaunchId = Schema.String.pipe(Schema.brand("LaunchId"))
export type LaunchId = typeof LaunchId.Type

export class LaunchRow extends Model.Class<LaunchRow>("LaunchRow")({
  id: Model.UuidV4Insert(LaunchId),
  /** Whose planet launched it: a platform user id that has a planet. */
  planetId: Schema.String,
  content: Schema.String,
  parentId: Schema.NullOr(Schema.String),
  rootId: Schema.NullOr(Schema.String),
  driftedFromId: Schema.NullOr(Schema.String),
  createdAt: Model.DateTimeInsert,
  /** Soft delete: set rows are hidden everywhere. */
  deletedAt: Schema.NullOr(Schema.DateTimeUtcFromString),
}) {}
