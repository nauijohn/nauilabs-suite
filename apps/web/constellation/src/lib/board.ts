import type { BoardEvent, BoardSnapshot, Card, List } from '@nauilabs/contracts/constellation/boards/responses'

/**
 * A board as the browser holds it, and the only ways it changes: an event
 * from the server, or a guess at what the server is about to say.
 *
 * Everything here is a pure function from one board to the next, so the same
 * code serves the live connection, the answers to our own requests, and the
 * tests.
 */
export type Board = BoardSnapshot
export type { BoardEvent, Card, List }

export type Applied =
  /** The event was the next one and is now part of the board. */
  | { readonly status: 'applied'; readonly board: Board }
  /** Already seen (it came both as the answer to a request and over the live connection). */
  | { readonly status: 'old'; readonly board: Board }
  /** At least one event before this one never arrived: load the board again. */
  | { readonly status: 'gap'; readonly board: Board }
  | { readonly status: 'deleted'; readonly board: Board }

const upsert = <T extends { readonly id: string }>(items: ReadonlyArray<T>, changed: ReadonlyArray<T>): ReadonlyArray<T> => {
  const incoming = new Map(changed.map((item) => [item.id, item]))
  const kept = items.map((item) => {
    const next = incoming.get(item.id)
    incoming.delete(item.id)
    return next ?? item
  })
  return [...kept, ...incoming.values()]
}

/** Applies one server event. Events are numbered; only the next number is ever applied. */
export function applyEvent(board: Board, event: BoardEvent): Applied {
  if (event.seq <= board.seq) return { status: 'old', board }
  if (event.seq > board.seq + 1) return { status: 'gap', board }

  const next = { ...board, seq: event.seq }
  const { change } = event
  switch (change.type) {
    case 'board.deleted':
      return { status: 'deleted', board: next }
    case 'board.renamed':
      return { status: 'applied', board: { ...next, name: change.name } }
    case 'member.joined':
      return {
        status: 'applied',
        board: { ...next, members: [...board.members.filter((member) => member.userId !== change.member.userId), change.member] },
      }
    case 'lists.changed':
      return { status: 'applied', board: { ...next, lists: upsert(board.lists, change.lists) } }
    case 'list.deleted':
      return {
        status: 'applied',
        board: {
          ...next,
          lists: board.lists.filter((list) => list.id !== change.listId),
          cards: board.cards.filter((card) => card.listId !== change.listId),
        },
      }
    case 'cards.changed':
      return { status: 'applied', board: { ...next, cards: upsert(board.cards, change.cards) } }
    case 'card.deleted':
      return { status: 'applied', board: { ...next, cards: board.cards.filter((card) => card.id !== change.cardId) } }
  }
}

const byPosition = <T extends { readonly id: string; readonly position: number }>(a: T, b: T) =>
  a.position - b.position || (a.id < b.id ? -1 : 1)

/** The board's lists, left to right. */
export const listsInOrder = (board: Board): ReadonlyArray<List> => [...board.lists].sort(byPosition)

/** A list's cards, top to bottom. */
export const cardsIn = (board: Board, listId: string): ReadonlyArray<Card> =>
  board.cards.filter((card) => card.listId === listId).sort(byPosition)

/** Which cards are under which list, in order, by id. What the board shows while a card is being dragged. */
export type CardOrder = Readonly<Record<string, ReadonlyArray<string>>>

export function orderOf(board: Board): Record<string, string[]> {
  return Object.fromEntries(board.lists.map((list) => [list.id, cardsIn(board, list.id).map((card) => card.id)]))
}

/**
 * The cards to show under a list. Normally the board's own order; during a
 * drag, the order the drag has made so far. The board can still change under
 * a drag: a card someone deleted drops out, and one someone added goes last.
 */
export function cardsUnder(board: Board, listId: string, order: CardOrder | null): ReadonlyArray<Card> {
  if (order === null) return cardsIn(board, listId)
  const byId = new Map(board.cards.map((card) => [card.id, card]))
  const placed = new Set(Object.values(order).flat())
  const dragged = (order[listId] ?? []).flatMap((id) => byId.get(id) ?? [])
  return [...dragged, ...cardsIn(board, listId).filter((card) => !placed.has(card.id))]
}

/** Where a card sits in an order: its list, and the card just below it (null at the end). */
export function placeOf(order: CardOrder, cardId: string): { readonly listId: string; readonly beforeId: string | null } | null {
  for (const [listId, ids] of Object.entries(order)) {
    const index = ids.indexOf(cardId)
    if (index !== -1) return { listId, beforeId: ids[index + 1] ?? null }
  }
  return null
}

/**
 * Moves a card at once, before the server has answered, so it stays where it
 * was dropped. The position is a guess between its new neighbours; the
 * server's event replaces it with the real one.
 */
export function moveCardLocally(board: Board, cardId: string, listId: string, beforeId: string | null): Board {
  const others = cardsIn(board, listId).filter((card) => card.id !== cardId)
  const found = beforeId === null ? -1 : others.findIndex((card) => card.id === beforeId)
  const index = found === -1 ? others.length : found
  const before = others[index - 1]?.position
  const after = others[index]?.position
  const position =
    before === undefined && after === undefined ? 0 : before === undefined ? after! - 1 : after === undefined ? before + 1 : (before + after) / 2
  return { ...board, cards: board.cards.map((card) => (card.id === cardId ? { ...card, listId, position } : card)) }
}

/** The same guess for a list moved one place left or right. Null when it can't go that way. */
export function neighbourMove(board: Board, listId: string, direction: 'left' | 'right'): { readonly beforeId: string | null } | null {
  const lists = listsInOrder(board)
  const index = lists.findIndex((list) => list.id === listId)
  if (index === -1) return null
  if (direction === 'left') return index === 0 ? null : { beforeId: lists[index - 1]!.id }
  if (index === lists.length - 1) return null
  return { beforeId: lists[index + 2]?.id ?? null }
}

export const removeCardLocally = (board: Board, cardId: string): Board => ({
  ...board,
  cards: board.cards.filter((card) => card.id !== cardId),
})

/** A few words on what an event did, for the screen reader's live region. */
export function describeEvent(board: Board, event: BoardEvent): string | null {
  const who = board.members.find((member) => member.userId === event.by)?.name ?? 'Someone'
  const { change } = event
  switch (change.type) {
    case 'cards.changed': {
      const [card] = change.cards
      if (card === undefined) return null
      const was = board.cards.find((existing) => existing.id === card.id)
      const list = board.lists.find((candidate) => candidate.id === card.listId)?.title ?? 'a list'
      if (was === undefined) return `${who} added “${card.title}” to ${list}`
      if (was.listId !== card.listId) return `${who} moved “${card.title}” to ${list}`
      if (was.version !== card.version) return `${who} edited “${card.title}”`
      return `${who} moved “${card.title}”`
    }
    case 'card.deleted': {
      const was = board.cards.find((existing) => existing.id === change.cardId)
      return was ? `${who} deleted “${was.title}”` : null
    }
    case 'lists.changed':
      return `${who} changed the lists`
    case 'list.deleted':
      return `${who} deleted a list`
    case 'member.joined':
      return `${change.member.name} joined the board`
    case 'board.renamed':
      return `${who} renamed the board to ${change.name}`
    case 'board.deleted':
      return `${who} deleted the board`
  }
}
