import { Schema } from "effect"
import { Model } from "effect/schema"

/**
 * Rows of the Constellation database. API responses use the shapes in the
 * contracts, which leave out what a client has no use for (a card's board,
 * a board's owner id).
 */
export const BoardId = Schema.String.pipe(Schema.brand("BoardId"))
export const ListId = Schema.String.pipe(Schema.brand("ListId"))
export const CardId = Schema.String.pipe(Schema.brand("CardId"))

export class BoardRow extends Model.Class<BoardRow>("BoardRow")({
  id: Model.UuidV4Insert(BoardId),
  name: Schema.String,
  /** A platform user id. */
  ownerId: Schema.String,
  inviteCode: Schema.String,
  /** The number of the last change made to the board. */
  seq: Schema.Number,
  createdAt: Schema.String,
  updatedAt: Schema.String,
}) {}

export class ListRow extends Model.Class<ListRow>("ListRow")({
  id: Model.UuidV4Insert(ListId),
  boardId: Schema.String,
  title: Schema.String,
  position: Schema.Number,
}) {}

export class CardRow extends Model.Class<CardRow>("CardRow")({
  id: Model.UuidV4Insert(CardId),
  boardId: Schema.String,
  listId: Schema.String,
  title: Schema.String,
  description: Schema.String,
  position: Schema.Number,
  /** Goes up with each change to the text. */
  version: Schema.Number,
  createdBy: Schema.String,
  updatedAt: Schema.String,
}) {}
