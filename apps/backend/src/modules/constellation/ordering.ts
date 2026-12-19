/**
 * Where things sit in an ordered list: lists on a board, cards in a list.
 *
 * Each item has a `position`, and items are shown in ascending order of it.
 * Moving an item gives it a position between its new neighbours, so a move
 * writes one row however long the list is. Halving the gap can't go on for
 * ever: when two neighbours get too close, the whole list is renumbered.
 */

/** The space left between items when they are numbered afresh. */
export const GAP = 1024
/** Neighbours closer than this are renumbered. Far above where doubles lose precision. */
export const MIN_GAP = 1e-6

export interface Placed {
  readonly id: string
  readonly position: number
}

export interface Placement {
  /** The moved item's new position. */
  readonly position: number
  /** Other items whose position had to change. Empty unless the list was renumbered. */
  readonly renumbered: ReadonlyArray<Placed>
}

/**
 * Puts `id` just before `beforeId` among `others`, or at the end when
 * `beforeId` is null or no longer there (it may have been moved away or
 * deleted a moment ago). `others` is the rest of the list in order, without
 * the item being placed.
 */
export const place = (others: ReadonlyArray<Placed>, id: string, beforeId: string | null): Placement => {
  const found = beforeId === null ? -1 : others.findIndex((item) => item.id === beforeId)
  const index = found === -1 ? others.length : found
  const before = others[index - 1]?.position
  const after = others[index]?.position

  const position =
    before === undefined && after === undefined
      ? GAP
      : before === undefined
        ? after! - GAP
        : after === undefined
          ? before + GAP
          : (before + after) / 2

  const cramped = (before !== undefined && position - before < MIN_GAP) || (after !== undefined && after - position < MIN_GAP)
  if (!cramped) return { position, renumbered: [] }

  const order = [...others.slice(0, index).map((item) => item.id), id, ...others.slice(index).map((item) => item.id)]
  const fresh = new Map(order.map((itemId, at) => [itemId, (at + 1) * GAP]))
  return {
    position: fresh.get(id)!,
    renumbered: others.filter((item) => fresh.get(item.id) !== item.position).map((item) => ({ id: item.id, position: fresh.get(item.id)! })),
  }
}
