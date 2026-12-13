import { describe, expect, it } from 'vitest'

import {
  applyEvent,
  type Board,
  type BoardEvent,
  type Card,
  cardsIn,
  cardsUnder,
  describeEvent,
  listsInOrder,
  moveCardLocally,
  neighbourMove,
  orderOf,
  placeOf,
} from '../board'

const card = (id: string, listId: string, position: number, extra: Partial<Card> = {}): Card => ({
  id,
  listId,
  title: id.toUpperCase(),
  description: '',
  position,
  version: 1,
  createdBy: 'u1',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...extra,
})

const board: Board = {
  id: 'b1',
  name: 'Launch plan',
  inviteCode: 'code',
  seq: 4,
  you: 'u1',
  members: [
    { userId: 'u1', name: 'Imani', colour: 0, owner: true },
    { userId: 'u2', name: 'Kofi', colour: 1, owner: false },
  ],
  lists: [
    { id: 'todo', title: 'To do', position: 1024 },
    { id: 'done', title: 'Done', position: 2048 },
  ],
  cards: [card('a', 'todo', 1024), card('b', 'todo', 2048), card('c', 'done', 1024)],
}

const event = (seq: number, change: BoardEvent['change'], by = 'u2'): BoardEvent => ({ boardId: 'b1', seq, by, at: '2026-01-01T00:00:01.000Z', change })

describe('applying events', () => {
  it('applies the next event and moves seq on', () => {
    const result = applyEvent(board, event(5, { type: 'cards.changed', cards: [card('a', 'done', 2048)] }))
    expect(result.status).toBe('applied')
    expect(result.board.seq).toBe(5)
    expect(cardsIn(result.board, 'todo').map((c) => c.id)).toEqual(['b'])
    expect(cardsIn(result.board, 'done').map((c) => c.id)).toEqual(['c', 'a'])
  })

  it('ignores an event it has already seen', () => {
    const result = applyEvent(board, event(4, { type: 'card.deleted', cardId: 'a' }))
    expect(result).toEqual({ status: 'old', board })
  })

  it('reports a gap instead of applying out of order', () => {
    const result = applyEvent(board, event(6, { type: 'card.deleted', cardId: 'a' }))
    expect(result).toEqual({ status: 'gap', board })
  })

  it('adds cards and lists it has not seen', () => {
    const added = applyEvent(board, event(5, { type: 'cards.changed', cards: [card('d', 'todo', 3072)] })).board
    expect(cardsIn(added, 'todo').map((c) => c.id)).toEqual(['a', 'b', 'd'])
    const listed = applyEvent(board, event(5, { type: 'lists.changed', lists: [{ id: 'doing', title: 'Doing', position: 1536 }] })).board
    expect(listsInOrder(listed).map((l) => l.title)).toEqual(['To do', 'Doing', 'Done'])
  })

  it('deleting a list takes its cards with it', () => {
    const result = applyEvent(board, event(5, { type: 'list.deleted', listId: 'todo' })).board
    expect(result.lists.map((l) => l.id)).toEqual(['done'])
    expect(result.cards.map((c) => c.id)).toEqual(['c'])
  })

  it('renames, joins and deletion', () => {
    expect(applyEvent(board, event(5, { type: 'board.renamed', name: 'Launch' })).board.name).toBe('Launch')
    const joined = applyEvent(board, event(5, { type: 'member.joined', member: { userId: 'u3', name: 'Ama', colour: 2, owner: false } })).board
    expect(joined.members.map((m) => m.name)).toEqual(['Imani', 'Kofi', 'Ama'])
    expect(applyEvent(board, event(5, { type: 'board.deleted' })).status).toBe('deleted')
  })
})

describe('moving cards', () => {
  it('reads the order off the board, and a card’s place in an order', () => {
    expect(orderOf(board)).toEqual({ todo: ['a', 'b'], done: ['c'] })
    expect(placeOf({ todo: ['a', 'c', 'b'], done: [] }, 'c')).toEqual({ listId: 'todo', beforeId: 'b' })
    expect(placeOf({ todo: ['a', 'b'], done: ['c'] }, 'c')).toEqual({ listId: 'done', beforeId: null })
    expect(placeOf({ todo: ['a'] }, 'zz')).toBeNull()
  })

  it('shows the order a drag has made, and keeps up with the board under it', () => {
    const ids = (listId: string, order: Parameters<typeof cardsUnder>[2]) => cardsUnder(board, listId, order).map((c: Card) => c.id)
    expect(ids('todo', null)).toEqual(['a', 'b'])
    // Mid-drag: c has been carried into To do.
    expect(ids('todo', { todo: ['a', 'c', 'b'], done: [] })).toEqual(['a', 'c', 'b'])
    expect(ids('done', { todo: ['a', 'c', 'b'], done: [] })).toEqual([])
    // The drag started before b was added and after a card "gone" was deleted.
    expect(ids('todo', { todo: ['gone', 'a'], done: ['c'] })).toEqual(['a', 'b'])
  })

  it('a local move puts the card where it was dropped', () => {
    expect(cardsIn(moveCardLocally(board, 'c', 'todo', 'b'), 'todo').map((c) => c.id)).toEqual(['a', 'c', 'b'])
    expect(cardsIn(moveCardLocally(board, 'b', 'todo', 'a'), 'todo').map((c) => c.id)).toEqual(['b', 'a'])
    expect(cardsIn(moveCardLocally(board, 'a', 'done', null), 'done').map((c) => c.id)).toEqual(['c', 'a'])
    expect(cardsIn(moveCardLocally(board, 'a', 'done', 'gone'), 'done').map((c) => c.id)).toEqual(['c', 'a'])
  })

  it('a list moves one place at a time, and not past the ends', () => {
    expect(neighbourMove(board, 'todo', 'left')).toBeNull()
    expect(neighbourMove(board, 'todo', 'right')).toEqual({ beforeId: null })
    expect(neighbourMove(board, 'done', 'left')).toEqual({ beforeId: 'todo' })
    expect(neighbourMove(board, 'done', 'right')).toBeNull()
  })
})

describe('describing events', () => {
  it('says who did what', () => {
    expect(describeEvent(board, event(5, { type: 'cards.changed', cards: [card('a', 'done', 9)] }))).toBe('Kofi moved “A” to Done')
    expect(describeEvent(board, event(5, { type: 'cards.changed', cards: [card('d', 'todo', 9)] }))).toBe('Kofi added “D” to To do')
    expect(describeEvent(board, event(5, { type: 'cards.changed', cards: [card('a', 'todo', 1024, { version: 2 })] }))).toBe('Kofi edited “A”')
    expect(describeEvent(board, event(5, { type: 'card.deleted', cardId: 'b' }))).toBe('Kofi deleted “B”')
  })
})
