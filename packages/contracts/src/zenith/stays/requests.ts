import { Schema } from "effect"

/** Query strings for /api/zenith/v1/stays routes. */

/**
 * A calendar date, `YYYY-MM-DD`, with no time or zone: the night a guest
 * arrives, or the morning they leave. The shape is checked here; whether the
 * day exists (no 31 February) is checked by the server, which answers
 * `invalid-dates`.
 */
export const IsoDate = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/))
export type IsoDate = typeof IsoDate.Type

/** A place or name search, as typed: trimmed, up to 60 characters. */
export const StayQuery = Schema.Trim.check(Schema.isMaxLength(60))

/** A guest count in a query string: one or two digits. */
export const GuestsParam = Schema.String.check(Schema.isPattern(/^\d{1,2}$/))
