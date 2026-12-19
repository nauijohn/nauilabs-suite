import { Schema } from "effect"
import { BoardEvent } from "@nauilabs/contracts/constellation/boards/responses"

/**
 * Messages on a board's live connection (a WebSocket at
 * /api/constellation/v1/boards/:id/live), as JSON text frames.
 *
 * The connection carries what the server tells everyone (changes, who is
 * here, where their pointers are) and the little a browser tells the server
 * about itself. Changes to the board are made through the HTTP API.
 */

/** One browser tab on the board. A person with two tabs open is here twice. */
export const Person = Schema.Struct({
  connectionId: Schema.String,
  userId: Schema.String,
  name: Schema.String,
  colour: Schema.Int,
})
export type Person = typeof Person.Type

/** A point on the board, in pixels from the top left of the board's own scrolling area. */
const Point = Schema.Struct({
  x: Schema.Number.check(Schema.isBetween({ minimum: 0, maximum: 100_000 })),
  y: Schema.Number.check(Schema.isBetween({ minimum: 0, maximum: 100_000 })),
})

export const ServerMessage = Schema.Union([
  /** First message: who you are here, who else is here, and the board's latest change number. */
  Schema.Struct({ type: Schema.Literal("hello"), you: Schema.String, seq: Schema.Int, people: Schema.Array(Person) }),
  Schema.Struct({ type: Schema.Literal("joined"), person: Person }),
  Schema.Struct({ type: Schema.Literal("left"), connectionId: Schema.String }),
  /** `at` is null when the pointer left the board. */
  Schema.Struct({ type: Schema.Literal("pointer"), connectionId: Schema.String, at: Schema.NullOr(Point) }),
  /** The card someone is dragging or editing, or null when they let go. */
  Schema.Struct({ type: Schema.Literal("holding"), connectionId: Schema.String, cardId: Schema.NullOr(Schema.String) }),
  Schema.Struct({ type: Schema.Literal("event"), event: BoardEvent }),
  Schema.Struct({ type: Schema.Literal("pong") }),
])
export type ServerMessage = typeof ServerMessage.Type

export const ClientMessage = Schema.Union([
  Schema.Struct({ type: Schema.Literal("pointer"), at: Schema.NullOr(Point) }),
  Schema.Struct({ type: Schema.Literal("holding"), cardId: Schema.NullOr(Schema.String.check(Schema.isMaxLength(64))) }),
  Schema.Struct({ type: Schema.Literal("ping") }),
])
export type ClientMessage = typeof ClientMessage.Type

/** The longest frame a browser may send. Anything longer is dropped. */
export const MAX_CLIENT_FRAME = 512
