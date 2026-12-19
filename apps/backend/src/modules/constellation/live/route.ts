import { Effect, Option, Queue, Schema } from "effect"
import { HttpRouter, HttpServerResponse } from "effect/http"
import { AccessTokens } from "../../../platform/auth/services/jwt.ts"
import { Boards } from "../boards/services/boards.ts"
import { ClientMessage, MAX_CLIENT_FRAME, type ServerMessage } from "./contracts.ts"
import { BoardHub } from "./services/hub.ts"

export const LIVE_PATH = "/api/constellation/v1/boards/:id/live"

const decodeClient = Schema.decodeUnknownOption(Schema.fromJsonString(ClientMessage))

/**
 * A board's live connection: GET /api/constellation/v1/boards/:id/live, upgraded
 * to a WebSocket.
 *
 * It is a plain route, not part of the HttpApi, because it never answers with
 * a body. The browser sends the same access cookie as for any other request
 * under /api, and the cookie is SameSite, so a page on another site can't
 * open this connection as the signed-in user. Refusals happen before the
 * upgrade, as ordinary 401 and 404 responses.
 *
 * Once open: the server says who is here, then forwards every change to the
 * board and what the others' pointers are doing. The browser only ever says
 * where its own pointer is and which card it is holding.
 */
export const LiveRouteLive = HttpRouter.use((router) =>
  Effect.gen(function* () {
    const tokens = yield* AccessTokens
    const boards = yield* Boards
    const hub = yield* BoardHub

    yield* router.add("GET", LIVE_PATH, (request) =>
      Effect.gen(function* () {
        const { id: boardId = "" } = yield* HttpRouter.params
        const session = yield* Effect.option(tokens.verify(request.cookies["access_token"] ?? ""))
        if (Option.isNone(session)) return HttpServerResponse.empty({ status: 401 })
        const member = yield* Effect.option(boards.member(boardId, session.value.userId))
        if (Option.isNone(member)) return HttpServerResponse.empty({ status: 404 })
        const { userId, name, colour } = member.value

        const socket = yield* request.upgrade
        yield* Effect.gen(function* () {
          const writer = yield* socket.writer
          const reader = yield* socket.reader
          const seat = yield* hub.join(boardId, { userId, name, colour })
          const mine = seat.person.connectionId

          // The seat is taken before `seq` is read, so any change after that
          // number is already waiting in the outbox: nothing falls in between.
          const hello: ServerMessage = { type: "hello", you: mine, seq: yield* boards.seq(boardId), people: seat.people }
          yield* writer.write(JSON.stringify(hello))
          yield* Effect.forkScoped(Effect.forever(Effect.flatMap(Queue.take(seat.outbox), writer.write)))

          const hear = (frame: string | Uint8Array) => {
            if (typeof frame !== "string" || frame.length > MAX_CLIENT_FRAME) return Effect.void
            const message = decodeClient(frame)
            if (Option.isNone(message)) return Effect.void
            switch (message.value.type) {
              case "pointer":
                return hub.tell(boardId, mine, { type: "pointer", connectionId: mine, at: message.value.at })
              case "holding":
                return hub.tell(boardId, mine, { type: "holding", connectionId: mine, cardId: message.value.cardId })
              case "ping":
                return hub.reply(boardId, mine, { type: "pong" })
            }
          }
          // Runs until the socket closes, which the reader reports as a failure.
          return yield* Effect.forever(Effect.flatMap(reader.pull, (frames) => Effect.forEach(frames, hear, { discard: true })))
        }).pipe(Effect.scoped, Effect.ignore)
        return HttpServerResponse.empty()
      }),
    )
  }),
)
