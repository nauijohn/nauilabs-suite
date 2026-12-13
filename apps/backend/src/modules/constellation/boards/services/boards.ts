import { Clock, Context, Effect, Layer, Schema, Semaphore } from "effect"
import { SqlClient } from "effect/sql/SqlClient"
import { withConstellationSql } from "../../db.ts"
import { BoardHub } from "../../live/services/hub.ts"
import { place, type Placed } from "../../ordering.ts"
import { BoardFull, BoardNotFound, CardChanged, CardNotFound, InviteNotFound, ListNotFound, NotBoardOwner } from "../contracts/errors.ts"
import {
  type EditCard,
  type JoinBoard,
  MAX_CARDS,
  MAX_LISTS,
  MAX_MEMBERS,
  type MoveCard,
  type NewBoard,
  type NewCard,
} from "../contracts/requests.ts"
import {
  type BoardChange,
  type BoardEvent,
  type BoardSnapshot,
  type BoardSummary,
  type Card,
  type Invite,
  type List,
  MEMBER_COLOURS,
  type Member,
} from "../contracts/responses.ts"
import { BoardRow, CardRow, ListRow } from "../models/rows.ts"
import { resolveEdit } from "./conflicts.ts"

/** The caller's place on a board, with what every request needs to know about the board. */
interface Seat {
  readonly userId: string
  readonly name: string
  readonly colour: number
  readonly ownerId: string
  readonly boardName: string
  readonly inviteCode: string
  readonly seq: number
}

/** What a new board starts with. */
const STARTING_LISTS = ["To do", "Doing", "Done"]

/** Letters and digits that can't be misread for each other (no 0/O, 1/I/L). */
const CODE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz"
const newInviteCode = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("")

const CARD = "id, list_id, title, description, position, version, created_by, updated_at"

/**
 * Boards, their lists and their cards.
 *
 * Every change is made here, one at a time: it is written, takes the board's
 * next `seq`, and is published to the hub for everyone watching. The answer to
 * whoever made the change is that same event, so the person who acted and the
 * people watching all learn of it in the same shape. Someone who isn't on a
 * board is told it doesn't exist.
 */
export class Boards extends Context.Service<
  Boards,
  {
    /** The caller's boards, the most recently changed first. */
    readonly list: (userId: string) => Effect.Effect<ReadonlyArray<BoardSummary>>
    readonly create: (userId: string, input: NewBoard) => Effect.Effect<BoardSummary>
    readonly snapshot: (boardId: string, userId: string) => Effect.Effect<BoardSnapshot, BoardNotFound>
    readonly rename: (boardId: string, userId: string, name: string) => Effect.Effect<BoardEvent, BoardNotFound | NotBoardOwner>
    readonly remove: (boardId: string, userId: string) => Effect.Effect<BoardEvent, BoardNotFound | NotBoardOwner>
    /** What an invite code leads to. */
    readonly invite: (code: string, userId: string) => Effect.Effect<Invite, InviteNotFound>
    /** Joins the board behind an invite code. Joining twice changes nothing. */
    readonly join: (userId: string, input: JoinBoard) => Effect.Effect<BoardSummary, InviteNotFound | BoardFull>
    /** Who the caller is on a board, for the live connection. */
    readonly member: (boardId: string, userId: string) => Effect.Effect<Member, BoardNotFound>
    /** The number of the board's last change; 0 if the board has gone. */
    readonly seq: (boardId: string) => Effect.Effect<number>

    readonly addList: (boardId: string, userId: string, title: string) => Effect.Effect<BoardEvent, BoardNotFound | BoardFull>
    readonly renameList: (boardId: string, userId: string, listId: string, title: string) => Effect.Effect<BoardEvent, BoardNotFound | ListNotFound>
    readonly moveList: (
      boardId: string,
      userId: string,
      listId: string,
      beforeId: string | null,
    ) => Effect.Effect<BoardEvent, BoardNotFound | ListNotFound>
    /** Deletes a list and the cards on it. */
    readonly removeList: (boardId: string, userId: string, listId: string) => Effect.Effect<BoardEvent, BoardNotFound | ListNotFound>

    readonly addCard: (boardId: string, userId: string, input: NewCard) => Effect.Effect<BoardEvent, BoardNotFound | ListNotFound | BoardFull>
    /** Changes a card's text. The event is null when the edit changed nothing. */
    readonly editCard: (
      boardId: string,
      userId: string,
      cardId: string,
      edit: EditCard,
    ) => Effect.Effect<{ readonly card: Card; readonly event: BoardEvent | null }, BoardNotFound | CardNotFound | CardChanged>
    readonly moveCard: (
      boardId: string,
      userId: string,
      cardId: string,
      to: MoveCard,
    ) => Effect.Effect<BoardEvent, BoardNotFound | CardNotFound | ListNotFound>
    readonly removeCard: (boardId: string, userId: string, cardId: string) => Effect.Effect<BoardEvent, BoardNotFound | CardNotFound>
  }
>()("constellation/Boards") {
  static readonly layer = withConstellationSql(
    Layer.effect(
      Boards,
      Effect.gen(function* () {
        const sql = yield* SqlClient
        const hub = yield* BoardHub
        // One change at a time, across all boards: events are then published in
        // the order their `seq` was taken. A single SQLite file is one writer anyway.
        const turn = yield* Semaphore.make(1)

        const now = Effect.map(Clock.currentTimeMillis, (millis) => new Date(millis).toISOString())

        const seat = (boardId: string, userId: string) =>
          sql<Seat>`
            SELECT m.user_id, m.name, m.colour, b.owner_id, b.name AS board_name, b.invite_code, b.seq
            FROM board_members m JOIN boards b ON b.id = m.board_id
            WHERE m.board_id = ${boardId} AND m.user_id = ${userId}`.pipe(
            Effect.orDie,
            Effect.flatMap(([row]) => (row === undefined ? Effect.fail(new BoardNotFound({ id: boardId })) : Effect.succeed(row))),
          )

        const owned = (boardId: string, userId: string) =>
          Effect.flatMap(seat(boardId, userId), (mine) =>
            mine.ownerId === userId ? Effect.succeed(mine) : Effect.fail(new NotBoardOwner({})),
          )

        const summaries = (userId: string, boardId?: string) =>
          sql<{ id: string; name: string; ownerId: string; members: number; cards: number; updatedAt: string }>`
            SELECT b.id, b.name, b.owner_id, b.updated_at,
                   (SELECT COUNT(*) FROM board_members x WHERE x.board_id = b.id) AS members,
                   (SELECT COUNT(*) FROM cards c WHERE c.board_id = b.id) AS cards
            FROM boards b JOIN board_members m ON m.board_id = b.id AND m.user_id = ${userId}
            WHERE ${boardId === undefined ? sql`1 = 1` : sql`b.id = ${boardId}`}
            ORDER BY b.updated_at DESC, b.rowid DESC`.pipe(
            Effect.orDie,
            Effect.map((rows) =>
              rows.map(
                (row): BoardSummary => ({
                  id: row.id,
                  name: row.name,
                  owner: row.ownerId === userId,
                  members: row.members,
                  cards: row.cards,
                  updatedAt: row.updatedAt,
                }),
              ),
            ),
          )

        const membersOf = (boardId: string, ownerId: string) =>
          sql<{ userId: string; name: string; colour: number }>`
            SELECT user_id, name, colour FROM board_members WHERE board_id = ${boardId} ORDER BY joined_at, rowid`.pipe(
            Effect.orDie,
            Effect.map((rows) => rows.map((row): Member => ({ ...row, owner: row.userId === ownerId }))),
          )

        const listsOf = (boardId: string) =>
          sql<List>`SELECT id, title, position FROM lists WHERE board_id = ${boardId} ORDER BY position, rowid`.pipe(Effect.orDie)

        const listIn = (boardId: string, listId: string) =>
          sql<List>`SELECT id, title, position FROM lists WHERE id = ${listId} AND board_id = ${boardId}`.pipe(
            Effect.orDie,
            Effect.flatMap(([row]) => (row === undefined ? Effect.fail(new ListNotFound({ id: listId })) : Effect.succeed(row))),
          )

        const cardIn = (boardId: string, cardId: string) =>
          sql<Card>`SELECT ${sql.literal(CARD)} FROM cards WHERE id = ${cardId} AND board_id = ${boardId}`.pipe(
            Effect.orDie,
            Effect.flatMap(([row]) => (row === undefined ? Effect.fail(new CardNotFound({ id: cardId })) : Effect.succeed(row))),
          )

        const cardsById = (ids: ReadonlyArray<string>) =>
          sql<Card>`SELECT ${sql.literal(CARD)} FROM cards WHERE ${sql.in("id", ids)} ORDER BY position`.pipe(Effect.orDie)

        const count = (table: "lists" | "cards" | "board_members", boardId: string) =>
          sql<{ n: number }>`SELECT COUNT(*) AS n FROM ${sql(table)} WHERE board_id = ${boardId}`.pipe(
            Effect.orDie,
            Effect.map(([row]) => row?.n ?? 0),
          )

        /**
         * Makes one change to a board: `work` writes it and says what changed,
         * the board's `seq` moves on in the same transaction, and the event is
         * published once that has committed. A failure in `work` undoes it all.
         */
        const change = <E>(boardId: string, userId: string, work: (at: string) => Effect.Effect<BoardChange, E>) =>
          Effect.gen(function* () {
            const at = yield* now
            const event = yield* (sql
              .withTransaction(
                Effect.gen(function* () {
                  const made = yield* work(at)
                  const [board] = yield* sql<{ seq: number }>`
                    UPDATE boards SET seq = seq + 1, updated_at = ${at} WHERE id = ${boardId} RETURNING seq`.pipe(Effect.orDie)
                  if (board === undefined) return yield* Effect.die(new Error(`board ${boardId} vanished mid-change`))
                  return { boardId, seq: board.seq, by: userId, at, change: made } satisfies BoardEvent
                }),
              )
              // Only the transaction's own BEGIN/COMMIT can still fail with a SqlError here.
              .pipe(Effect.tapError((error) => (isSqlError(error) ? Effect.die(error) : Effect.void))) as Effect.Effect<BoardEvent, E>)
            yield* hub.publish(event)
            return event
          }).pipe(Semaphore.withPermit(turn))

        const insertList = (boardId: string, title: string, position: number) =>
          Effect.gen(function* () {
            const row = yield* ListRow.insert.makeEffect({ boardId, title, position }).pipe(Effect.orDie)
            yield* sql`INSERT INTO lists ${sql.insert(yield* Schema.encodeEffect(ListRow.insert)(row).pipe(Effect.orDie))}`.pipe(Effect.orDie)
            return { id: row.id as string, title, position } satisfies List
          })

        return Boards.of({
          list: (userId) => summaries(userId),

          create: Effect.fn("Boards.create")(function* (userId, input) {
            const at = yield* now
            const row = yield* BoardRow.insert
              .makeEffect({ name: input.name, ownerId: userId, inviteCode: newInviteCode(), seq: 0, createdAt: at, updatedAt: at })
              .pipe(Effect.orDie)
            const encoded = yield* Schema.encodeEffect(BoardRow.insert)(row).pipe(Effect.orDie)
            yield* sql
              .withTransaction(
                Effect.gen(function* () {
                  yield* sql`INSERT INTO boards ${sql.insert(encoded)}`
                  yield* sql`INSERT INTO board_members ${sql.insert({ boardId: row.id, userId, name: input.displayName, colour: 0, joinedAt: at })}`
                  for (const [index, title] of STARTING_LISTS.entries()) yield* insertList(row.id, title, place([], "", null).position * (index + 1))
                }),
              )
              .pipe(Effect.orDie)
            const [summary] = yield* summaries(userId, row.id)
            return summary!
          }),

          snapshot: Effect.fn("Boards.snapshot")(function* (boardId, userId) {
            // One transaction, so the lists, the cards and `seq` describe the same moment.
            return yield* sql
              .withTransaction(
                Effect.gen(function* () {
                  const mine = yield* seat(boardId, userId)
                  return {
                    id: boardId,
                    name: mine.boardName,
                    inviteCode: mine.inviteCode,
                    seq: mine.seq,
                    you: userId,
                    members: yield* membersOf(boardId, mine.ownerId),
                    lists: yield* listsOf(boardId),
                    cards: yield* sql<Card>`SELECT ${sql.literal(CARD)} FROM cards WHERE board_id = ${boardId} ORDER BY position, rowid`.pipe(
                      Effect.orDie,
                    ),
                  } satisfies BoardSnapshot
                }),
              )
              .pipe(Effect.catchTag("SqlError", Effect.die))
          }),

          rename: Effect.fn("Boards.rename")(function* (boardId, userId, name) {
            yield* owned(boardId, userId)
            return yield* change(boardId, userId, () =>
              sql`UPDATE boards SET name = ${name} WHERE id = ${boardId}`.pipe(
                Effect.orDie,
                Effect.as<BoardChange>({ type: "board.renamed", name }),
              ),
            )
          }),

          remove: Effect.fn("Boards.remove")(function* (boardId, userId) {
            const mine = yield* owned(boardId, userId)
            const at = yield* now
            // The board's row goes, and its `seq` with it, so this last event is numbered by hand.
            yield* sql`DELETE FROM boards WHERE id = ${boardId}`.pipe(Effect.orDie)
            const event: BoardEvent = { boardId, seq: mine.seq + 1, by: userId, at, change: { type: "board.deleted" } }
            yield* hub.publish(event)
            return event
          }, Semaphore.withPermit(turn)),

          invite: Effect.fn("Boards.invite")(function* (code, userId) {
            const [board] = yield* sql<{ id: string; name: string }>`SELECT id, name FROM boards WHERE invite_code = ${code}`.pipe(Effect.orDie)
            if (board === undefined) return yield* new InviteNotFound({})
            const members = yield* sql<{ userId: string }>`SELECT user_id FROM board_members WHERE board_id = ${board.id}`.pipe(Effect.orDie)
            return { boardId: board.id, boardName: board.name, members: members.length, joined: members.some((m) => m.userId === userId) }
          }),

          join: Effect.fn("Boards.join")(function* (userId, input) {
            const [board] = yield* sql<{ id: string; ownerId: string }>`SELECT id, owner_id FROM boards WHERE invite_code = ${input.code}`.pipe(
              Effect.orDie,
            )
            if (board === undefined) return yield* new InviteNotFound({})
            const [already] = yield* summaries(userId, board.id)
            if (already !== undefined) return already

            yield* change(board.id, userId, (at) =>
              Effect.gen(function* () {
                const taken = yield* count("board_members", board.id)
                if (taken >= MAX_MEMBERS) return yield* new BoardFull({ limit: "members", max: MAX_MEMBERS })
                const member: Member = { userId, name: input.displayName, colour: taken % MEMBER_COLOURS, owner: false }
                yield* sql`INSERT OR IGNORE INTO board_members ${sql.insert({
                  boardId: board.id,
                  userId,
                  name: member.name,
                  colour: member.colour,
                  joinedAt: at,
                })}`.pipe(Effect.orDie)
                return { type: "member.joined", member } satisfies BoardChange
              }),
            )
            const [summary] = yield* summaries(userId, board.id)
            return summary!
          }),

          member: (boardId, userId) =>
            Effect.map(seat(boardId, userId), (mine) => ({
              userId,
              name: mine.name,
              colour: mine.colour,
              owner: mine.ownerId === userId,
            })),

          seq: (boardId) =>
            sql<{ seq: number }>`SELECT seq FROM boards WHERE id = ${boardId}`.pipe(
              Effect.orDie,
              Effect.map(([row]) => row?.seq ?? 0),
            ),

          addList: Effect.fn("Boards.addList")(function* (boardId, userId, title) {
            yield* seat(boardId, userId)
            return yield* change(boardId, userId, () =>
              Effect.gen(function* () {
                const lists = yield* listsOf(boardId)
                if (lists.length >= MAX_LISTS) return yield* new BoardFull({ limit: "lists", max: MAX_LISTS })
                const list = yield* insertList(boardId, title, place(lists, "", null).position)
                return { type: "lists.changed", lists: [list] } satisfies BoardChange
              }),
            )
          }),

          renameList: Effect.fn("Boards.renameList")(function* (boardId, userId, listId, title) {
            yield* seat(boardId, userId)
            return yield* change(boardId, userId, () =>
              Effect.gen(function* () {
                const list = yield* listIn(boardId, listId)
                yield* sql`UPDATE lists SET title = ${title} WHERE id = ${listId}`.pipe(Effect.orDie)
                return { type: "lists.changed", lists: [{ ...list, title }] } satisfies BoardChange
              }),
            )
          }),

          moveList: Effect.fn("Boards.moveList")(function* (boardId, userId, listId, beforeId) {
            yield* seat(boardId, userId)
            return yield* change(boardId, userId, () =>
              Effect.gen(function* () {
                const list = yield* listIn(boardId, listId)
                const others = (yield* listsOf(boardId)).filter((other) => other.id !== listId)
                const placed = place(others, listId, beforeId === listId ? null : beforeId)
                const moved: ReadonlyArray<Placed> = [{ id: listId, position: placed.position }, ...placed.renumbered]
                for (const item of moved) yield* sql`UPDATE lists SET position = ${item.position} WHERE id = ${item.id}`.pipe(Effect.orDie)
                const titles = new Map([[listId, list.title], ...others.map((other) => [other.id, other.title] as const)])
                return {
                  type: "lists.changed",
                  lists: moved.map((item) => ({ id: item.id, title: titles.get(item.id)!, position: item.position })),
                } satisfies BoardChange
              }),
            )
          }),

          removeList: Effect.fn("Boards.removeList")(function* (boardId, userId, listId) {
            yield* seat(boardId, userId)
            return yield* change(boardId, userId, () =>
              Effect.gen(function* () {
                yield* listIn(boardId, listId)
                yield* sql`DELETE FROM lists WHERE id = ${listId}`.pipe(Effect.orDie)
                return { type: "list.deleted", listId } satisfies BoardChange
              }),
            )
          }),

          addCard: Effect.fn("Boards.addCard")(function* (boardId, userId, input) {
            yield* seat(boardId, userId)
            return yield* change(boardId, userId, (at) =>
              Effect.gen(function* () {
                yield* listIn(boardId, input.listId)
                if ((yield* count("cards", boardId)) >= MAX_CARDS) return yield* new BoardFull({ limit: "cards", max: MAX_CARDS })
                const [last] = yield* sql<{ position: number }>`
                  SELECT position FROM cards WHERE list_id = ${input.listId} ORDER BY position DESC LIMIT 1`.pipe(Effect.orDie)
                const position = place(last === undefined ? [] : [{ id: "last", position: last.position }], "", null).position
                const row = yield* CardRow.insert
                  .makeEffect({
                    boardId,
                    listId: input.listId,
                    title: input.title,
                    description: "",
                    position,
                    version: 1,
                    createdBy: userId,
                    updatedAt: at,
                  })
                  .pipe(Effect.orDie)
                yield* sql`INSERT INTO cards ${sql.insert(yield* Schema.encodeEffect(CardRow.insert)(row).pipe(Effect.orDie))}`.pipe(Effect.orDie)
                return { type: "cards.changed", cards: yield* cardsById([row.id]) } satisfies BoardChange
              }),
            )
          }),

          editCard: Effect.fn("Boards.editCard")(function* (boardId, userId, cardId, edit) {
            yield* seat(boardId, userId)
            // Decided before taking a turn: most edits that change nothing never need one.
            const before = yield* cardIn(boardId, cardId)
            if (resolveEdit(before, edit).kind === "unchanged") return { card: before, event: null }

            const event = yield* change(boardId, userId, (at) =>
              Effect.gen(function* () {
                // Read again inside the turn: someone may have saved since the check above.
                const current = yield* cardIn(boardId, cardId)
                const outcome = resolveEdit(current, edit)
                if (outcome.kind === "conflict") return yield* new CardChanged({ card: current })
                if (outcome.kind === "apply") {
                  yield* sql`UPDATE cards SET title = ${outcome.title}, description = ${outcome.description},
                                             version = version + 1, updated_at = ${at}
                             WHERE id = ${cardId}`.pipe(Effect.orDie)
                }
                return { type: "cards.changed", cards: yield* cardsById([cardId]) } satisfies BoardChange
              }),
            )
            const card = event.change.type === "cards.changed" ? event.change.cards[0] : undefined
            return { card: card ?? before, event }
          }),

          moveCard: Effect.fn("Boards.moveCard")(function* (boardId, userId, cardId, to) {
            yield* seat(boardId, userId)
            return yield* change(boardId, userId, (at) =>
              Effect.gen(function* () {
                yield* cardIn(boardId, cardId)
                yield* listIn(boardId, to.listId)
                const others = yield* sql<Placed>`
                  SELECT id, position FROM cards WHERE list_id = ${to.listId} AND id <> ${cardId} ORDER BY position, rowid`.pipe(Effect.orDie)
                const placed = place(others, cardId, to.beforeId === cardId ? null : to.beforeId)
                yield* sql`UPDATE cards SET list_id = ${to.listId}, position = ${placed.position}, updated_at = ${at}
                           WHERE id = ${cardId}`.pipe(Effect.orDie)
                for (const item of placed.renumbered) {
                  yield* sql`UPDATE cards SET position = ${item.position} WHERE id = ${item.id}`.pipe(Effect.orDie)
                }
                const changed = yield* cardsById([cardId, ...placed.renumbered.map((item) => item.id)])
                return { type: "cards.changed", cards: changed } satisfies BoardChange
              }),
            )
          }),

          removeCard: Effect.fn("Boards.removeCard")(function* (boardId, userId, cardId) {
            yield* seat(boardId, userId)
            return yield* change(boardId, userId, () =>
              Effect.gen(function* () {
                yield* cardIn(boardId, cardId)
                yield* sql`DELETE FROM cards WHERE id = ${cardId}`.pipe(Effect.orDie)
                return { type: "card.deleted", cardId } satisfies BoardChange
              }),
            )
          }),
        })
      }),
    ),
  )
}

const isSqlError = (error: unknown): boolean => typeof error === "object" && error !== null && "_tag" in error && error._tag === "SqlError"
