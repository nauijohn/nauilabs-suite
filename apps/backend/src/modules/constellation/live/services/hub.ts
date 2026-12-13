import { Context, Effect, Layer, Queue, type Scope } from "effect"
import type { BoardEvent } from "../../boards/contracts/responses.ts"
import type { Person, ServerMessage } from "../contracts.ts"

/** How many unsent messages one connection may pile up. */
const BACKLOG = 512

/** One browser tab's place on a board: who it is, and the messages waiting to be sent to it. */
export interface Seat {
  readonly person: Person
  /** Everyone on the board when this seat was taken, this one included. */
  readonly people: ReadonlyArray<Person>
  /** Messages for this connection, as JSON text, in the order to send them. */
  readonly outbox: Queue.Dequeue<string>
}

interface Connection {
  readonly person: Person
  readonly outbox: Queue.Queue<string>
}

/**
 * Who is watching each board right now, and the way to reach them.
 *
 * It lives in this process's memory, so it only reaches the people connected
 * to this server. Running several servers would need something shared behind
 * `publish` and `tell` (a message broker); nothing else would change.
 */
export class BoardHub extends Context.Service<
  BoardHub,
  {
    /** Takes a seat for as long as the scope lasts, and tells the others on the board. */
    readonly join: (boardId: string, who: Omit<Person, "connectionId">) => Effect.Effect<Seat, never, Scope.Scope>
    /** Sends a change to everyone on its board. */
    readonly publish: (event: BoardEvent) => Effect.Effect<void>
    /** Sends a message to everyone on the board except one connection. */
    readonly tell: (boardId: string, exceptConnectionId: string, message: ServerMessage) => Effect.Effect<void>
    /** Sends a message to one connection. */
    readonly reply: (boardId: string, connectionId: string, message: ServerMessage) => Effect.Effect<void>
    /** Who is on a board right now. */
    readonly people: (boardId: string) => Effect.Effect<ReadonlyArray<Person>>
  }
>()("constellation/BoardHub") {
  static readonly layer = Layer.sync(BoardHub, () => {
    const boards = new Map<string, Map<string, Connection>>()

    // A sliding queue: a connection that can't keep up loses its oldest
    // messages, not the server its memory. The gap in `seq` that leaves
    // behind is what tells that client to load the board again.
    const send = (boardId: string, message: ServerMessage, to: (connection: Connection) => boolean) =>
      Effect.sync(() => {
        const frame = JSON.stringify(message)
        for (const connection of boards.get(boardId)?.values() ?? []) {
          if (to(connection)) Queue.offerUnsafe(connection.outbox, frame)
        }
      })

    const leave = (boardId: string, connectionId: string) =>
      Effect.gen(function* () {
        const seats = boards.get(boardId)
        if (seats === undefined || !seats.delete(connectionId)) return
        if (seats.size === 0) boards.delete(boardId)
        yield* send(boardId, { type: "left", connectionId }, () => true)
      })

    return BoardHub.of({
      join: (boardId, who) =>
        Effect.acquireRelease(
          Effect.gen(function* () {
            const person: Person = { ...who, connectionId: crypto.randomUUID() }
            const outbox = yield* Queue.sliding<string>(BACKLOG)
            yield* send(boardId, { type: "joined", person }, () => true)
            const seats = boards.get(boardId) ?? new Map<string, Connection>()
            boards.set(boardId, seats)
            seats.set(person.connectionId, { person, outbox })
            return { person, outbox, people: [...seats.values()].map((seat) => seat.person) } satisfies Seat
          }),
          (seat) => Effect.andThen(leave(boardId, seat.person.connectionId), Queue.shutdown(seat.outbox)),
        ),
      publish: (event) => send(event.boardId, { type: "event", event }, () => true),
      tell: (boardId, exceptConnectionId, message) => send(boardId, message, (c) => c.person.connectionId !== exceptConnectionId),
      reply: (boardId, connectionId, message) => send(boardId, message, (c) => c.person.connectionId === connectionId),
      people: (boardId) => Effect.sync(() => [...(boards.get(boardId)?.values() ?? [])].map((seat) => seat.person)),
    })
  })
}
