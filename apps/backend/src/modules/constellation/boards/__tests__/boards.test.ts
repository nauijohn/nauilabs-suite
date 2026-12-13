import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp, type TestClient } from "../../../../test/app.ts"
import { CONSTELLATION, json, problemType, signup } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"
type Card = { id: string; listId: string; title: string; description: string; position: number; version: number }
type List = { id: string; title: string; position: number }
type Snapshot = {
  id: string
  name: string
  inviteCode: string
  seq: number
  you: string
  members: Array<{ userId: string; name: string; colour: number; owner: boolean }>
  lists: Array<List>
  cards: Array<Card>
}
type Event = { boardId: string; seq: number; by: string; change: { type: string; cards?: Array<Card>; lists?: Array<List> } }

const person = async (email: string) => {
  const c = app.client()
  await signup(c, email)
  return c
}
const boards = `${CONSTELLATION}/boards`
const newBoard = async (c: TestClient, name = "Launch plan") =>
  (await (await c.fetch(boards, json({ name, displayName: "Imani" }))).json()) as { id: string; name: string; owner: boolean; members: number }
const snapshot = async (c: TestClient, id: string) => (await (await c.fetch(`${boards}/${id}`)).json()) as Snapshot
const join = (c: TestClient, code: string, displayName = "Kofi") => c.fetch(`${boards}/join`, json({ code, displayName }))
const addCard = async (c: TestClient, id: string, listId: string, title: string) =>
  ((await (await c.fetch(`${boards}/${id}/cards`, json({ listId, title }))).json()) as Event).change.cards![0]!
const move = (c: TestClient, id: string, cardId: string, listId: string, beforeId: string | null) =>
  c.fetch(`${boards}/${id}/cards/${cardId}/move`, json({ listId, beforeId }))
const edit = (c: TestClient, id: string, cardId: string, body: object) => c.fetch(`${boards}/${id}/cards/${cardId}`, json(body, "PATCH"))
/** The titles of a list's cards, in the order they are shown. */
const titles = (board: Snapshot, listId: string) =>
  board.cards
    .filter((card) => card.listId === listId)
    .sort((a, b) => a.position - b.position)
    .map((card) => card.title)

describe("constellation: boards", () => {
  test("every route needs a session", async () => {
    app = await makeTestApp()
    expect((await app.fetch(boards)).status).toBe(401)
    expect((await app.fetch(boards, json({ name: "x", displayName: "y" }))).status).toBe(401)
    expect((await app.fetch(`${boards}/x`)).status).toBe(401)
    expect((await app.fetch(`${boards}/x/live`)).status).toBe(401)
  })

  test("a new board has its owner and three lists", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    const res = await imani.fetch(boards, json({ name: "  Launch plan ", displayName: "Imani" }))
    expect(res.status).toBe(201)
    const made = (await res.json()) as { id: string }
    const board = await snapshot(imani, made.id)
    expect(board).toMatchObject({ name: "Launch plan", seq: 0, cards: [] })
    expect(board.lists.map((list) => list.title)).toEqual(["To do", "Doing", "Done"])
    expect(board.members).toEqual([{ userId: board.you, name: "Imani", colour: 0, owner: true }])
    expect(await (await imani.fetch(boards)).json()).toMatchObject([{ id: made.id, owner: true, members: 1, cards: 0 }])
  })

  test("names are checked", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    expect((await imani.fetch(boards, json({ name: "   ", displayName: "Imani" }))).status).toBe(400)
    expect((await imani.fetch(boards, json({ name: "x".repeat(61), displayName: "Imani" }))).status).toBe(400)
  })

  test("someone who isn't on a board is told it doesn't exist", async () => {
    app = await makeTestApp()
    const board = await newBoard(await person("a@b.co"))
    const stranger = await person("c@d.co")
    const res = await stranger.fetch(`${boards}/${board.id}`)
    expect(res.status).toBe(404)
    expect(await problemType(res)).toBe(`${PROBLEM}board-not-found`)
    expect((await stranger.fetch(`${boards}/${board.id}/lists`, json({ title: "Mine now" }))).status).toBe(404)
    expect(await (await stranger.fetch(boards)).json()).toEqual([])
  })
})

describe("constellation: invites", () => {
  test("the invite code lets someone else onto the board, once", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    const board = await newBoard(imani)
    const { inviteCode } = await snapshot(imani, board.id)

    const kofi = await person("c@d.co")
    expect(await (await kofi.fetch(`${CONSTELLATION}/invites/${inviteCode}`)).json()).toEqual({
      boardId: board.id,
      boardName: "Launch plan",
      members: 1,
      joined: false,
    })
    expect((await join(kofi, inviteCode)).status).toBe(200)
    expect((await join(kofi, inviteCode, "Someone else")).status).toBe(200)

    const after = await snapshot(kofi, board.id)
    expect(after.members.map((m) => [m.name, m.colour, m.owner])).toEqual([
      ["Imani", 0, true],
      ["Kofi", 1, false],
    ])
    // Joining is a change to the board; joining again is not.
    expect(after.seq).toBe(1)
  })

  test("a wrong code is refused", async () => {
    app = await makeTestApp()
    const kofi = await person("c@d.co")
    const res = await join(kofi, "nope")
    expect(res.status).toBe(404)
    expect(await problemType(res)).toBe(`${PROBLEM}invite-not-found`)
  })

  test("only the owner can rename or delete the board", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    const board = await newBoard(imani)
    const kofi = await person("c@d.co")
    await join(kofi, (await snapshot(imani, board.id)).inviteCode)

    expect((await kofi.fetch(`${boards}/${board.id}`, json({ name: "Kofi's" }, "PATCH"))).status).toBe(403)
    expect((await kofi.fetch(`${boards}/${board.id}`, { method: "DELETE" })).status).toBe(403)
    expect((await imani.fetch(`${boards}/${board.id}`, json({ name: "Launch" }, "PATCH"))).status).toBe(200)
    expect((await snapshot(kofi, board.id)).name).toBe("Launch")
    expect((await imani.fetch(`${boards}/${board.id}`, { method: "DELETE" })).status).toBe(200)
    expect((await kofi.fetch(`${boards}/${board.id}`)).status).toBe(404)
  })
})

describe("constellation: lists and cards", () => {
  test("each change takes the board's next number and answers its event", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    const board = await newBoard(imani)
    const [todo] = (await snapshot(imani, board.id)).lists

    const res = await imani.fetch(`${boards}/${board.id}/cards`, json({ listId: todo!.id, title: "Book the venue" }))
    expect(res.status).toBe(201)
    const event = (await res.json()) as Event
    expect(event).toMatchObject({ boardId: board.id, seq: 1, change: { type: "cards.changed" } })
    expect(event.change.cards).toMatchObject([{ listId: todo!.id, title: "Book the venue", description: "", version: 1 }])

    const second = (await (await imani.fetch(`${boards}/${board.id}/lists`, json({ title: "Blocked" }))).json()) as Event
    expect(second.seq).toBe(2)
    expect((await snapshot(imani, board.id)).seq).toBe(2)
  })

  test("cards go to the end of their list, and can be moved anywhere", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    const board = await newBoard(imani)
    const [todo, doing] = (await snapshot(imani, board.id)).lists
    const a = await addCard(imani, board.id, todo!.id, "A")
    const b = await addCard(imani, board.id, todo!.id, "B")
    const c = await addCard(imani, board.id, todo!.id, "C")
    expect(titles(await snapshot(imani, board.id), todo!.id)).toEqual(["A", "B", "C"])

    // C to the front, A between C and B.
    await move(imani, board.id, c.id, todo!.id, a.id)
    await move(imani, board.id, a.id, todo!.id, b.id)
    expect(titles(await snapshot(imani, board.id), todo!.id)).toEqual(["C", "A", "B"])

    // B to another list; then A after it.
    const moved = (await (await move(imani, board.id, b.id, doing!.id, null)).json()) as Event
    expect(moved.change.cards).toMatchObject([{ id: b.id, listId: doing!.id }])
    await move(imani, board.id, a.id, doing!.id, null)
    const after = await snapshot(imani, board.id)
    expect(titles(after, todo!.id)).toEqual(["C"])
    expect(titles(after, doing!.id)).toEqual(["B", "A"])
  })

  test("moving a card onto itself or before a card that has gone still works", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    const board = await newBoard(imani)
    const [todo] = (await snapshot(imani, board.id)).lists
    const a = await addCard(imani, board.id, todo!.id, "A")
    await addCard(imani, board.id, todo!.id, "B")
    expect((await move(imani, board.id, a.id, todo!.id, a.id)).status).toBe(200)
    expect((await move(imani, board.id, a.id, todo!.id, "gone")).status).toBe(200)
    expect(titles(await snapshot(imani, board.id), todo!.id)).toEqual(["B", "A"])
    expect((await move(imani, board.id, a.id, "no-such-list", null)).status).toBe(404)
    expect((await move(imani, board.id, "no-such-card", todo!.id, null)).status).toBe(404)
  })

  test("lists can be renamed, moved and deleted with their cards", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    const board = await newBoard(imani)
    const [todo, doing, done] = (await snapshot(imani, board.id)).lists
    await addCard(imani, board.id, doing!.id, "Half done")

    await imani.fetch(`${boards}/${board.id}/lists/${done!.id}/move`, json({ beforeId: todo!.id }))
    await imani.fetch(`${boards}/${board.id}/lists/${todo!.id}`, json({ title: "Next" }, "PATCH"))
    expect((await imani.fetch(`${boards}/${board.id}/lists/${doing!.id}`, { method: "DELETE" })).status).toBe(200)

    const after = await snapshot(imani, board.id)
    expect(after.lists.map((list) => list.title)).toEqual(["Done", "Next"])
    expect(after.cards).toEqual([])
    expect((await imani.fetch(`${boards}/${board.id}/lists/${doing!.id}`, { method: "DELETE" })).status).toBe(404)
  })

  test("a card can be deleted", async () => {
    app = await makeTestApp()
    const imani = await person("a@b.co")
    const board = await newBoard(imani)
    const [todo] = (await snapshot(imani, board.id)).lists
    const a = await addCard(imani, board.id, todo!.id, "A")
    const res = await imani.fetch(`${boards}/${board.id}/cards/${a.id}`, { method: "DELETE" })
    expect(((await res.json()) as Event).change).toEqual({ type: "card.deleted", cardId: a.id } as never)
    expect((await snapshot(imani, board.id)).cards).toEqual([])
  })
})

describe("constellation: two people editing one card", () => {
  const twoOnABoard = async () => {
    const imani = await person("a@b.co")
    const board = await newBoard(imani)
    const start = await snapshot(imani, board.id)
    const kofi = await person("c@d.co")
    await join(kofi, start.inviteCode)
    const card = await addCard(imani, board.id, start.lists[0]!.id, "Write the brief")
    return { imani, kofi, board, card }
  }

  test("an edit raises the card's version", async () => {
    app = await makeTestApp()
    const { imani, board, card } = await twoOnABoard()
    const res = await edit(imani, board.id, card.id, { baseVersion: 1, description: "Two pages at most." })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { card: Card; event: Event | null }
    expect(body.card).toMatchObject({ title: "Write the brief", description: "Two pages at most.", version: 2 })
    expect(body.event?.change.type).toBe("cards.changed")
  })

  test("the second of two edits from the same version is refused, with the card as it now is", async () => {
    app = await makeTestApp()
    const { imani, kofi, board, card } = await twoOnABoard()
    expect((await edit(imani, board.id, card.id, { baseVersion: 1, title: "Write the launch brief" })).status).toBe(200)

    const late = await edit(kofi, board.id, card.id, { baseVersion: 1, description: "Kofi's notes" })
    expect(late.status).toBe(409)
    const problem = (await late.json()) as { type: string; card: Card }
    expect(problem.type).toBe(`${PROBLEM}card-changed`)
    expect(problem.card).toMatchObject({ title: "Write the launch brief", description: "", version: 2 })

    // Having seen the new text, the same edit on the new version goes through.
    expect((await edit(kofi, board.id, card.id, { baseVersion: 2, description: "Kofi's notes" })).status).toBe(200)
    const [after] = (await snapshot(imani, board.id)).cards
    expect(after).toMatchObject({ title: "Write the launch brief", description: "Kofi's notes", version: 3 })
  })

  test("an edit that changes nothing is not a change to the board", async () => {
    app = await makeTestApp()
    const { imani, board, card } = await twoOnABoard()
    const before = (await snapshot(imani, board.id)).seq
    const body = (await (await edit(imani, board.id, card.id, { baseVersion: 1, title: "Write the brief" })).json()) as { event: Event | null }
    expect(body.event).toBeNull()
    expect((await snapshot(imani, board.id)).seq).toBe(before)
  })

  test("moving a card doesn't get in the way of editing it", async () => {
    app = await makeTestApp()
    const { imani, kofi, board, card } = await twoOnABoard()
    const lists = (await snapshot(imani, board.id)).lists
    await move(kofi, board.id, card.id, lists[1]!.id, null)
    expect((await edit(imani, board.id, card.id, { baseVersion: 1, title: "Write the brief today" })).status).toBe(200)
    expect((await snapshot(imani, board.id)).cards[0]).toMatchObject({ listId: lists[1]!.id, title: "Write the brief today" })
  })
})
