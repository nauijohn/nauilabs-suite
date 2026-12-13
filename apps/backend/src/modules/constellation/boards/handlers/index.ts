import { Effect } from "effect"
import { HttpApiBuilder } from "effect/http-api"
import { Api } from "../../../../api.ts"
import { CurrentUser } from "../../../../platform/auth/security.ts"
import type { EditCard, JoinBoard, MoveCard, MoveList, NewBoard, NewCard, NewList, RenameBoard, RenameList } from "../contracts/requests.ts"
import { Boards } from "../services/boards.ts"

type OnBoard = { readonly params: { readonly id: string } }
type OnList = { readonly params: { readonly id: string; readonly listId: string } }
type OnCard = { readonly params: { readonly id: string; readonly cardId: string } }
type With<P> = { readonly payload: P }

const me = Effect.gen(function* () {
  return (yield* CurrentUser).userId
})

/**
 * Handler table for the routes in ../routes.ts. Each one is the signed-in
 * user asking the Boards service for something; the rules are all in the
 * service. Boards is provided app-wide (app.ts appServices).
 */
export const BoardsHandlersLive = HttpApiBuilder.group(Api, "constellationBoards", (handlers) =>
  handlers
    .handle("list", () => Effect.gen(function* () {
      return yield* (yield* Boards).list(yield* me)
    }))
    .handle("create", ({ payload }: With<NewBoard>) => Effect.gen(function* () {
      return yield* (yield* Boards).create(yield* me, payload)
    }))
    .handle("join", ({ payload }: With<JoinBoard>) => Effect.gen(function* () {
      return yield* (yield* Boards).join(yield* me, payload)
    }))
    .handle("invite", ({ params }: { readonly params: { readonly code: string } }) => Effect.gen(function* () {
      return yield* (yield* Boards).invite(params.code, yield* me)
    }))
    .handle("get", ({ params }: OnBoard) => Effect.gen(function* () {
      return yield* (yield* Boards).snapshot(params.id, yield* me)
    }))
    .handle("rename", ({ params, payload }: OnBoard & With<RenameBoard>) => Effect.gen(function* () {
      return yield* (yield* Boards).rename(params.id, yield* me, payload.name)
    }))
    .handle("remove", ({ params }: OnBoard) => Effect.gen(function* () {
      return yield* (yield* Boards).remove(params.id, yield* me)
    }))
    .handle("addList", ({ params, payload }: OnBoard & With<NewList>) => Effect.gen(function* () {
      return yield* (yield* Boards).addList(params.id, yield* me, payload.title)
    }))
    .handle("renameList", ({ params, payload }: OnList & With<RenameList>) => Effect.gen(function* () {
      return yield* (yield* Boards).renameList(params.id, yield* me, params.listId, payload.title)
    }))
    .handle("moveList", ({ params, payload }: OnList & With<MoveList>) => Effect.gen(function* () {
      return yield* (yield* Boards).moveList(params.id, yield* me, params.listId, payload.beforeId)
    }))
    .handle("removeList", ({ params }: OnList) => Effect.gen(function* () {
      return yield* (yield* Boards).removeList(params.id, yield* me, params.listId)
    }))
    .handle("addCard", ({ params, payload }: OnBoard & With<NewCard>) => Effect.gen(function* () {
      return yield* (yield* Boards).addCard(params.id, yield* me, payload)
    }))
    .handle("editCard", ({ params, payload }: OnCard & With<EditCard>) => Effect.gen(function* () {
      return yield* (yield* Boards).editCard(params.id, yield* me, params.cardId, payload)
    }))
    .handle("moveCard", ({ params, payload }: OnCard & With<MoveCard>) => Effect.gen(function* () {
      return yield* (yield* Boards).moveCard(params.id, yield* me, params.cardId, payload)
    }))
    .handle("removeCard", ({ params }: OnCard) => Effect.gen(function* () {
      return yield* (yield* Boards).removeCard(params.id, yield* me, params.cardId)
    })),
)
