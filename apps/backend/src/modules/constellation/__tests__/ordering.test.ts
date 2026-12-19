import { describe, expect, test } from "bun:test"
import { GAP, MIN_GAP, place, type Placed } from "../ordering.ts"

const list = (...positions: Array<number>): Array<Placed> => positions.map((position, index) => ({ id: `i${index}`, position }))
const sorted = (items: ReadonlyArray<Placed>) => [...items].sort((a, b) => a.position - b.position).map((item) => item.id)

describe("constellation: ordering", () => {
  test("the first item in an empty list", () => {
    expect(place([], "x", null)).toEqual({ position: GAP, renumbered: [] })
  })

  test("at the end, at the start and in between", () => {
    const others = list(1024, 2048)
    expect(place(others, "x", null).position).toBe(3072)
    expect(place(others, "x", "i0").position).toBe(0)
    expect(place(others, "x", "i1").position).toBe(1536)
  })

  test("a neighbour that has gone means the end", () => {
    expect(place(list(1024, 2048), "x", "gone").position).toBe(3072)
  })

  test("one move never touches the other items", () => {
    expect(place(list(1024, 2048, 3072), "x", "i2").renumbered).toEqual([])
  })

  test("a gap that has run out renumbers the list, keeping the order", () => {
    const others = list(1, 1 + MIN_GAP)
    const placed = place(others, "x", "i1")
    expect(placed.position).toBe(2 * GAP)
    expect(placed.renumbered).toEqual([
      { id: "i0", position: GAP },
      { id: "i1", position: 3 * GAP },
    ])
    const after = [...others.map((item) => placed.renumbered.find((r) => r.id === item.id) ?? item), { id: "x", position: placed.position }]
    expect(sorted(after)).toEqual(["i0", "x", "i1"])
  })

  test("many inserts into the same spot stay in order", () => {
    let items: Array<Placed> = list(1024, 2048)
    for (let n = 0; n < 200; n++) {
      const placed = place(items, `n${n}`, "i1")
      items = [...items.map((item) => placed.renumbered.find((r) => r.id === item.id) ?? item), { id: `n${n}`, position: placed.position }]
      items.sort((a, b) => a.position - b.position)
    }
    expect(items[0]!.id).toBe("i0")
    expect(items.at(-1)!.id).toBe("i1")
    expect(items.at(-2)!.id).toBe("n199")
    expect(new Set(items.map((item) => item.position)).size).toBe(202)
  })
})
