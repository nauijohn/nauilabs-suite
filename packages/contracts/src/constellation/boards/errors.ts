import { Schema } from "effect"
import { HttpApiError } from "effect/http-api"
import { problemType } from "@nauilabs/contracts/platform/problems"
import { Card } from "@nauilabs/contracts/constellation/boards/responses"

/** No such board, or the caller isn't on it: the two are not told apart. */
export class BoardNotFound extends HttpApiError.Problem<BoardNotFound>()(
  "BoardNotFound",
  { type: problemType("board-not-found"), status: 404, title: "Board not found" },
  { id: Schema.String },
) {}

export class ListNotFound extends HttpApiError.Problem<ListNotFound>()(
  "ListNotFound",
  { type: problemType("list-not-found"), status: 404, title: "List not found" },
  { id: Schema.String },
) {}

export class CardNotFound extends HttpApiError.Problem<CardNotFound>()(
  "CardNotFound",
  { type: problemType("card-not-found"), status: 404, title: "Card not found" },
  { id: Schema.String },
) {}

export class InviteNotFound extends HttpApiError.Problem<InviteNotFound>()(
  "InviteNotFound",
  { type: problemType("invite-not-found"), status: 404, title: "This invite link doesn’t work" },
  {},
) {}

/** Only the board's owner can do this. */
export class NotBoardOwner extends HttpApiError.Problem<NotBoardOwner>()(
  "NotBoardOwner",
  { type: problemType("not-board-owner"), status: 403, title: "Only the board’s owner can do that" },
  {},
) {}

export const BoardLimit = Schema.Literals(["lists", "cards", "members"])
export type BoardLimit = typeof BoardLimit.Type

export class BoardFull extends HttpApiError.Problem<BoardFull>()(
  "BoardFull",
  { type: problemType("board-full"), status: 422, title: "This board is full" },
  { limit: BoardLimit, max: Schema.Number },
) {}

/**
 * Someone else changed the card's text after the editor opened it. `card` is
 * the card as it is now, so the editor can show both versions.
 */
export class CardChanged extends HttpApiError.Problem<CardChanged>()(
  "CardChanged",
  { type: problemType("card-changed"), status: 409, title: "Someone else changed this card" },
  { card: Card },
) {}
