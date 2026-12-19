import { afterEach, describe, expect, test } from "bun:test"
import { CONSTELLATION, json } from "../../../../test/http.ts"
import { type LiveApp, liveUser, makeLiveApp } from "../../../../test/live.ts"

let app: LiveApp
const sockets: Array<WebSocket> = []
afterEach(async () => {
  for (const socket of sockets.splice(0)) socket.close()
  await app?.dispose()
})

type Message = { type: string; [key: string]: unknown }

/** A WebSocket that keeps what it hears, so a test can wait for a particular message. */
const connect = (url: string, cookie: string) => {
  const socket = new WebSocket(url, { headers: { cookie } } as never)
  sockets.push(socket)
  const heard: Array<Message> = []
  const waiting: Array<() => void> = []
  socket.addEventListener("message", (event) => {
    heard.push(JSON.parse(String(event.data)) as Message)
    for (const wake of waiting.splice(0)) wake()
  })
  const next = async (wanted: (message: Message) => boolean, within = 3000): Promise<Message> => {
    const deadline = Date.now() + within
    for (;;) {
      const index = heard.findIndex(wanted)
      if (index !== -1) return heard.splice(index, 1)[0]!
      if (Date.now() > deadline) throw new Error(`no such message; heard ${JSON.stringify(heard)}`)
      await Promise.race([new Promise<void>((resolve) => waiting.push(resolve)), new Promise((resolve) => setTimeout(resolve, 100))])
    }
  }
  const opened = new Promise<boolean>((resolve) => {
    socket.addEventListener("open", () => resolve(true))
    socket.addEventListener("error", () => resolve(false))
    socket.addEventListener("close", () => resolve(false))
  })
  return { socket, next, opened, say: (message: object) => socket.send(JSON.stringify(message)) }
}
const ofType = (type: string) => (message: Message) => message.type === type

const boardWithTwo = async () => {
  app = await makeLiveApp()
  const imani = await liveUser(app, "a@b.co")
  const kofi = await liveUser(app, "c@d.co")
  const board = (await (await imani.fetch(`${CONSTELLATION}/boards`, json({ name: "Launch plan", displayName: "Imani" }))).json()) as { id: string }
  const snapshot = (await (await imani.fetch(`${CONSTELLATION}/boards/${board.id}`)).json()) as { inviteCode: string; lists: Array<{ id: string }> }
  await kofi.fetch(`${CONSTELLATION}/boards/join`, json({ code: snapshot.inviteCode, displayName: "Kofi" }))
  const live = `${app.ws}${CONSTELLATION}/boards/${board.id}/live`
  return { imani, kofi, board, snapshot, live }
}

describe("constellation: the live connection", () => {
  test("it is refused without a session, and for a board you aren't on", async () => {
    const { live } = await boardWithTwo()
    expect(await connect(live, "").opened).toBe(false)
    const stranger = await liveUser(app, "e@f.co")
    expect(await connect(live, stranger.cookie).opened).toBe(false)
  })

  test("you are told who is here, and when people come and go", async () => {
    const { imani, kofi, live } = await boardWithTwo()
    const first = connect(live, imani.cookie)
    const hello = await first.next(ofType("hello"))
    // One change so far: Kofi joining the board.
    expect(hello).toMatchObject({ seq: 1, people: [{ name: "Imani", colour: 0 }] })

    const second = connect(live, kofi.cookie)
    const theirs = await second.next(ofType("hello"))
    expect((theirs.people as Array<{ name: string }>).map((p) => p.name)).toEqual(["Imani", "Kofi"])
    const joined = await first.next(ofType("joined"))
    expect(joined.person).toMatchObject({ name: "Kofi", colour: 1, connectionId: theirs.you })

    second.socket.close()
    expect(await first.next(ofType("left"))).toMatchObject({ connectionId: theirs.you })
  })

  test("a change made over HTTP reaches everyone watching, the person who made it included", async () => {
    const { imani, kofi, board, snapshot, live } = await boardWithTwo()
    const hers = connect(live, imani.cookie)
    const his = connect(live, kofi.cookie)
    await hers.next(ofType("hello"))
    await his.next(ofType("hello"))

    const made = (await (await kofi.fetch(`${CONSTELLATION}/boards/${board.id}/cards`, json({ listId: snapshot.lists[0]!.id, title: "Book the venue" }))).json()) as {
      seq: number
    }
    for (const watcher of [hers, his]) {
      const message = await watcher.next(ofType("event"))
      expect(message.event).toMatchObject({ seq: made.seq, change: { type: "cards.changed", cards: [{ title: "Book the venue" }] } })
    }
  })

  test("pointers and held cards go to the others, never back to the sender", async () => {
    const { imani, kofi, live } = await boardWithTwo()
    const hers = connect(live, imani.cookie)
    const hello = await hers.next(ofType("hello"))
    const his = connect(live, kofi.cookie)
    await his.next(ofType("hello"))

    hers.say({ type: "pointer", at: { x: 120, y: 48 } })
    hers.say({ type: "holding", cardId: "card-1" })
    expect(await his.next(ofType("pointer"))).toEqual({ type: "pointer", connectionId: hello.you as string, at: { x: 120, y: 48 } })
    expect(await his.next(ofType("holding"))).toEqual({ type: "holding", connectionId: hello.you as string, cardId: "card-1" })

    // Nonsense is dropped without closing the connection, and a ping is answered to the sender alone.
    hers.say({ type: "pointer", at: { x: -5, y: "no" } })
    hers.socket.send("not json")
    hers.say({ type: "ping" })
    expect(await hers.next(ofType("pong"))).toEqual({ type: "pong" })
    await expect(hers.next(ofType("pointer"), 200)).rejects.toThrow()
  })
})
