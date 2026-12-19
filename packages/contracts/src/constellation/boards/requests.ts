import { Schema } from "effect"

/** Request bodies for /api/constellation/v1 routes. */

export const MAX_LISTS = 20
export const MAX_CARDS = 500
export const MAX_MEMBERS = 50

const Title = (max: number) => Schema.Trim.check(Schema.isMinLength(1), Schema.isMaxLength(max))

export const BoardName = Title(60)
export const ListTitle = Title(60)
export const CardTitle = Title(200)
export const CardDescription = Schema.String.check(Schema.isMaxLength(4000))
/** What other people on a board see you as. Chosen per board; the account's email is never shown. */
export const DisplayName = Title(30)

export const NewBoard = Schema.Struct({ name: BoardName, displayName: DisplayName })
export type NewBoard = typeof NewBoard.Type

export const RenameBoard = Schema.Struct({ name: BoardName })
export type RenameBoard = typeof RenameBoard.Type

/** Joining with the code from an invite link. */
export const JoinBoard = Schema.Struct({ code: Schema.String, displayName: DisplayName })
export type JoinBoard = typeof JoinBoard.Type

export const NewList = Schema.Struct({ title: ListTitle })
export type NewList = typeof NewList.Type

export const RenameList = Schema.Struct({ title: ListTitle })
export type RenameList = typeof RenameList.Type

/** Where something goes: just before `beforeId`, or at the end when it is null. */
const Before = Schema.NullOr(Schema.String)

export const MoveList = Schema.Struct({ beforeId: Before })
export type MoveList = typeof MoveList.Type

export const NewCard = Schema.Struct({ listId: Schema.String, title: CardTitle })
export type NewCard = typeof NewCard.Type

/**
 * Editing a card's text. `baseVersion` is the card's version when the editor
 * opened it: the server uses it to tell whether someone else has changed the
 * text since (see the backend's cards/services/conflicts.ts).
 */
export const EditCard = Schema.Struct({
  baseVersion: Schema.Int,
  title: Schema.optional(CardTitle),
  description: Schema.optional(CardDescription),
})
export type EditCard = typeof EditCard.Type

export const MoveCard = Schema.Struct({ listId: Schema.String, beforeId: Before })
export type MoveCard = typeof MoveCard.Type
