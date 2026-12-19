import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp } from "../../../../test/app.ts"
import { json, problemType, signup, ZENITH } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"
type Stay = { slug: string; country: string; maxGuests: number; amenities: Array<string>; nightlyCents: number }

const stays = async (query = "") => {
  const res = await app.fetch(`${ZENITH}/stays${query}`)
  return { res, found: res.status === 200 ? ((await res.json()) as Array<Stay>) : [] }
}
const RIDGE = "warrumbungle-ridge-cabin"

// The test clock starts on 2026-01-01.
describe("zenith: browsing stays", () => {
  test("anyone can see the whole catalogue, in catalogue order", async () => {
    app = await makeTestApp()
    const { res, found } = await stays()
    expect(res.status).toBe(200)
    expect(found).toHaveLength(18)
    expect(found[0]).toMatchObject({ slug: RIDGE, nightlyCents: 28_500, amenities: expect.arrayContaining(["telescope"]) })
  })

  test("a search matches the name, region or country, in any case", async () => {
    app = await makeTestApp()
    const nz = (await stays("?q=new%20ZEALAND")).found
    expect(nz.length).toBeGreaterThan(1)
    expect(nz.every((stay) => stay.country === "New Zealand")).toBe(true)
    expect((await stays("?q=ridgeline")).found.map((stay) => stay.slug)).toEqual([RIDGE])
    expect((await stays("?q=100%25")).found).toEqual([])
  })

  test("a guest count leaves out stays that are too small", async () => {
    app = await makeTestApp()
    const { found } = await stays("?guests=5")
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((stay) => stay.maxGuests >= 5)).toBe(true)
  })

  test("one stay by its slug; an unknown slug is 404", async () => {
    app = await makeTestApp()
    expect(await (await app.fetch(`${ZENITH}/stays/${RIDGE}`)).json()).toMatchObject({ slug: RIDGE, bortle: 1, currency: "AUD" })
    const missing = await app.fetch(`${ZENITH}/stays/nowhere`)
    expect(missing.status).toBe(404)
    expect(await problemType(missing)).toBe(`${PROBLEM}stay-not-found`)
  })

  test("dates come as a pair, and must be bookable", async () => {
    app = await makeTestApp()
    const half = (await stays("?checkIn=2026-03-10")).res
    expect(half.status).toBe(422)
    expect(await half.json()).toMatchObject({ type: `${PROBLEM}invalid-dates`, reason: "half-a-range" })
    expect(await (await stays("?checkIn=2025-12-30&checkOut=2026-01-02")).res.json()).toMatchObject({ reason: "in-the-past" })
    expect((await stays("?checkIn=10-03-2026&checkOut=2026-03-12")).res.status).toBe(400)
  })
})

describe("zenith: availability", () => {
  const book = (checkIn: string, checkOut: string) =>
    app.fetch(`${ZENITH}/bookings`, json({ staySlug: RIDGE, checkIn, checkOut, guests: 2 }))
  const slugs = async (checkIn: string, checkOut: string) =>
    (await stays(`?checkIn=${checkIn}&checkOut=${checkOut}`)).found.map((stay) => stay.slug)

  test("a stay held for some of the nights asked for is left out of the search", async () => {
    app = await makeTestApp()
    await signup(app)
    expect((await book("2026-03-10", "2026-03-13")).status).toBe(201)

    expect(await slugs("2026-03-12", "2026-03-15")).not.toContain(RIDGE)
    expect(await slugs("2026-03-08", "2026-03-11")).not.toContain(RIDGE)
    expect(await slugs("2026-03-12", "2026-03-15")).toHaveLength(17)
  })

  test("arriving the day someone leaves, or leaving the day they arrive, is fine", async () => {
    app = await makeTestApp()
    await signup(app)
    await book("2026-03-10", "2026-03-13")
    expect(await slugs("2026-03-13", "2026-03-15")).toContain(RIDGE)
    expect(await slugs("2026-03-08", "2026-03-10")).toContain(RIDGE)
  })

  test("the calendar is told which nights are taken, and forgets a hold that ran out", async () => {
    app = await makeTestApp()
    await signup(app)
    await book("2026-03-10", "2026-03-13")
    const nights = () => app.client().fetch(`${ZENITH}/stays/${RIDGE}/booked-nights`).then((res) => res.json())
    expect(await nights()).toEqual(["2026-03-10", "2026-03-11", "2026-03-12"])
    app.advance("16 minutes")
    expect(await nights()).toEqual([])
    expect((await app.fetch(`${ZENITH}/stays/nowhere/booked-nights`)).status).toBe(404)
  })
})
