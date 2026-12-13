import { Schema } from "effect"

/** How many colours members are told apart by. The web app owns the palette. */
export const MEMBER_COLOURS = 8

export const Member = Schema.Struct({
  userId: Schema.String,
  name: Schema.String,
  /** 0 to MEMBER_COLOURS - 1, handed out in joining order. */
  colour: Schema.Int,
  owner: Schema.Boolean,
})
export type Member = typeof Member.Type

export const List = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  /** Lists are shown in ascending order of this. Only its order means anything. */
  position: Schema.Number,
})
export type List = typeof List.Type

export const Card = Schema.Struct({
  id: Schema.String,
  listId: Schema.String,
  title: Schema.String,
  description: Schema.String,
  /** Cards in a list are shown in ascending order of this. */
  position: Schema.Number,
  /** Goes up by one each time the title or description changes. Moving a card leaves it alone. */
  version: Schema.Int,
  createdBy: Schema.String,
  updatedAt: Schema.String,
})
export type Card = typeof Card.Type

/** A board in the list of your boards. */
export const BoardSummary = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  owner: Schema.Boolean,
  members: Schema.Int,
  cards: Schema.Int,
  updatedAt: Schema.String,
})
export type BoardSummary = typeof BoardSummary.Type

/** Everything on a board at one moment. `seq` is the number of the last change it includes. */
export const BoardSnapshot = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  /** The code in the invite link. Any member can share it. */
  inviteCode: Schema.String,
  seq: Schema.Int,
  /** The caller's own user id, to tell "you" apart from everyone else. */
  you: Schema.String,
  members: Schema.Array(Member),
  lists: Schema.Array(List),
  cards: Schema.Array(Card),
})
export type BoardSnapshot = typeof BoardSnapshot.Type

/** What an invite link leads to, shown before joining. */
export const Invite = Schema.Struct({
  boardId: Schema.String,
  boardName: Schema.String,
  members: Schema.Int,
  /** True when the caller is already on the board. */
  joined: Schema.Boolean,
})
export type Invite = typeof Invite.Type

/**
 * One change to a board. Every change gets the board's next `seq`, is answered
 * to whoever made it, and is sent to everyone watching the board. A change
 * names the whole new state of what it touched, so applying one twice is
 * harmless, and a client that sees a gap in `seq` knows to load the board again.
 */
export const BoardChange = Schema.Union([
  Schema.Struct({ type: Schema.Literal("board.renamed"), name: Schema.String }),
  Schema.Struct({ type: Schema.Literal("board.deleted") }),
  Schema.Struct({ type: Schema.Literal("member.joined"), member: Member }),
  /** Lists that were added, renamed or moved. */
  Schema.Struct({ type: Schema.Literal("lists.changed"), lists: Schema.Array(List) }),
  /** A list was deleted, and its cards with it. */
  Schema.Struct({ type: Schema.Literal("list.deleted"), listId: Schema.String }),
  /** Cards that were added, edited or moved. More than one when a list had to be renumbered. */
  Schema.Struct({ type: Schema.Literal("cards.changed"), cards: Schema.Array(Card) }),
  Schema.Struct({ type: Schema.Literal("card.deleted"), cardId: Schema.String }),
])
export type BoardChange = typeof BoardChange.Type

export const BoardEvent = Schema.Struct({
  boardId: Schema.String,
  seq: Schema.Int,
  /** The user who made the change. */
  by: Schema.String,
  at: Schema.String,
  change: BoardChange,
})
export type BoardEvent = typeof BoardEvent.Type
