import { Schema } from "effect"
import { HttpApiEndpoint, HttpApiGroup, HttpApiSchema } from "effect/http-api"
import { Unauthorized } from "../../../platform/auth/contracts/errors.ts"
import { Authentication } from "../../../platform/auth/security.ts"
import { BoardFull, BoardNotFound, CardChanged, CardNotFound, InviteNotFound, ListNotFound, NotBoardOwner } from "./contracts/errors.ts"
import { EditCard, JoinBoard, MoveCard, MoveList, NewBoard, NewCard, NewList, RenameBoard, RenameList } from "./contracts/requests.ts"
import { BoardEvent, BoardSnapshot, BoardSummary, Card, Invite } from "./contracts/responses.ts"

const board = { id: Schema.String }
const list = { id: Schema.String, listId: Schema.String }
const card = { id: Schema.String, cardId: Schema.String }

/**
 * Boards you are on. Every route needs the access cookie. A route that changes
 * a board answers the event that everyone watching the board is also sent.
 * The live connection itself is not here: see ../live/route.ts. Handlers: ./handlers.
 */
export class BoardsGroup extends HttpApiGroup.make("constellationBoards")
  .add(
    HttpApiEndpoint.get("list", "/boards", { success: Schema.Array(BoardSummary), error: Unauthorized }),
    HttpApiEndpoint.post("create", "/boards", {
      payload: NewBoard,
      success: BoardSummary.pipe(HttpApiSchema.status(201)),
      error: Unauthorized,
    }),
    HttpApiEndpoint.post("join", "/boards/join", {
      payload: JoinBoard,
      success: BoardSummary,
      error: [InviteNotFound, BoardFull, Unauthorized],
    }),
    HttpApiEndpoint.get("invite", "/invites/:code", {
      params: { code: Schema.String },
      success: Invite,
      error: [InviteNotFound, Unauthorized],
    }),
    HttpApiEndpoint.get("get", "/boards/:id", { params: board, success: BoardSnapshot, error: [BoardNotFound, Unauthorized] }),
    HttpApiEndpoint.patch("rename", "/boards/:id", {
      params: board,
      payload: RenameBoard,
      success: BoardEvent,
      error: [BoardNotFound, NotBoardOwner, Unauthorized],
    }),
    HttpApiEndpoint.delete("remove", "/boards/:id", {
      params: board,
      success: BoardEvent,
      error: [BoardNotFound, NotBoardOwner, Unauthorized],
    }),

    HttpApiEndpoint.post("addList", "/boards/:id/lists", {
      params: board,
      payload: NewList,
      success: BoardEvent.pipe(HttpApiSchema.status(201)),
      error: [BoardNotFound, BoardFull, Unauthorized],
    }),
    HttpApiEndpoint.patch("renameList", "/boards/:id/lists/:listId", {
      params: list,
      payload: RenameList,
      success: BoardEvent,
      error: [BoardNotFound, ListNotFound, Unauthorized],
    }),
    HttpApiEndpoint.post("moveList", "/boards/:id/lists/:listId/move", {
      params: list,
      payload: MoveList,
      success: BoardEvent,
      error: [BoardNotFound, ListNotFound, Unauthorized],
    }),
    HttpApiEndpoint.delete("removeList", "/boards/:id/lists/:listId", {
      params: list,
      success: BoardEvent,
      error: [BoardNotFound, ListNotFound, Unauthorized],
    }),

    HttpApiEndpoint.post("addCard", "/boards/:id/cards", {
      params: board,
      payload: NewCard,
      success: BoardEvent.pipe(HttpApiSchema.status(201)),
      error: [BoardNotFound, ListNotFound, BoardFull, Unauthorized],
    }),
    HttpApiEndpoint.patch("editCard", "/boards/:id/cards/:cardId", {
      params: card,
      payload: EditCard,
      success: Schema.Struct({ card: Card, event: Schema.NullOr(BoardEvent) }),
      error: [BoardNotFound, CardNotFound, CardChanged, Unauthorized],
    }),
    HttpApiEndpoint.post("moveCard", "/boards/:id/cards/:cardId/move", {
      params: card,
      payload: MoveCard,
      success: BoardEvent,
      error: [BoardNotFound, CardNotFound, ListNotFound, Unauthorized],
    }),
    HttpApiEndpoint.delete("removeCard", "/boards/:id/cards/:cardId", {
      params: card,
      success: BoardEvent,
      error: [BoardNotFound, CardNotFound, Unauthorized],
    }),
  )
  .middleware(Authentication) {}
