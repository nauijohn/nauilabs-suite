import { afterEach, describe, expect, test } from "bun:test"
import { makeTestApp, type TestApp, type TestClient } from "../../../../test/app.ts"
import { json, problemType, refresh, signup, ZENITH } from "../../../../test/http.ts"

let app: TestApp
afterEach(() => app?.dispose())

const PROBLEM = "https://nauilabs.dev/problems/"
const RIDGE = "warrumbungle-ridge-cabin" // $285 a night, $60 cleaning, sleeps 4
type Booking = {
  id: string
  reference: string
  status: string
  nights: number
  totalCents: number
  holdExpiresAt: string | null
  paidWith: { brand: string; last4: string } | null
  refundedCents: number
  refundableCents: number
  cancellable: boolean
  cancelledAt: string | null
  stay: { slug: string }
}

const GOOD = "4242424242424242"
const card = (number = GOOD, expYear = 2030) => ({ card: { number, expMonth: 12, expYear, cvc: "123", name: "Imani Okafor" } })

const guest = async (email: string) => {
  const c = app.client()
  await signup(c, email)
  return c
}
const reserve = (c: TestClient, checkIn = "2026-03-10", checkOut = "2026-03-13", extra: object = {}) =>
  c.fetch(`${ZENITH}/bookings`, json({ staySlug: RIDGE, checkIn, checkOut, guests: 2, ...extra }))
const booked = async (c: TestClient, checkIn?: string, checkOut?: string) => (await (await reserve(c, checkIn, checkOut)).json()) as Booking
const pay = (c: TestClient, id: string, body = card()) => c.fetch(`${ZENITH}/bookings/${id}/pay`, json(body))
const cancel = (c: TestClient, id: string) => c.fetch(`${ZENITH}/bookings/${id}/cancel`, { method: "POST" })
const read = async (c: TestClient, id: string) => (await (await c.fetch(`${ZENITH}/bookings/${id}`)).json()) as Booking

// The test clock starts at 2026-01-01T00:00:00Z.
describe("zenith: reserving", () => {
  test("every bookings route needs a session", async () => {
    app = await makeTestApp()
    expect((await app.fetch(`${ZENITH}/bookings`)).status).toBe(401)
    expect((await reserve(app)).status).toBe(401)
    expect((await pay(app, "x")).status).toBe(401)
    expect((await cancel(app, "x")).status).toBe(401)
  })

  test("reserving holds the nights for 15 minutes at the stay's price", async () => {
    app = await makeTestApp()
    const res = await reserve(await guest("a@b.co"))
    expect(res.status).toBe(201)
    const booking = (await res.json()) as Booking
    expect(booking).toMatchObject({
      status: "pending",
      nights: 3,
      totalCents: 3 * 28_500 + 6_000,
      holdExpiresAt: "2026-01-01T00:15:00.000Z",
      paidWith: null,
      cancellable: true,
      stay: { slug: RIDGE },
    })
    expect(booking.reference).toMatch(/^ZN-[2-9A-HJ-NP-Z]{6}$/)
  })

  test.each([
    ["2025-12-30", "2026-01-02", "in-the-past"],
    ["2026-03-13", "2026-03-10", "out-before-in"],
    ["2026-03-01", "2026-04-15", "too-long"],
    ["2026-02-30", "2026-03-03", "not-a-date"],
    ["2027-03-01", "2027-03-04", "too-far-ahead"],
  ])("%s to %s is refused: %s", async (checkIn, checkOut, reason) => {
    app = await makeTestApp()
    const res = await reserve(await guest("a@b.co"), checkIn, checkOut)
    expect(res.status).toBe(422)
    expect(await res.json()).toMatchObject({ type: `${PROBLEM}invalid-dates`, reason })
  })

  test("more guests than the stay sleeps, or a stay that isn't there, is refused", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const crowded = await reserve(c, undefined, undefined, { guests: 5 })
    expect(crowded.status).toBe(422)
    expect(await crowded.json()).toMatchObject({ type: `${PROBLEM}too-many-guests`, maxGuests: 4 })
    expect((await reserve(c, undefined, undefined, { staySlug: "nowhere" })).status).toBe(404)
    expect((await reserve(c, undefined, undefined, { guests: 0 })).status).toBe(400)
  })
})

describe("zenith: no double bookings", () => {
  test("nights someone holds can't be reserved by anyone else", async () => {
    app = await makeTestApp()
    await reserve(await guest("a@b.co"))
    const res = await reserve(await guest("c@d.co"), "2026-03-12", "2026-03-14")
    expect(res.status).toBe(409)
    expect(await problemType(res)).toBe(`${PROBLEM}dates-unavailable`)
  })

  test("back-to-back stays share a changeover day", async () => {
    app = await makeTestApp()
    await reserve(await guest("a@b.co"))
    expect((await reserve(await guest("c@d.co"), "2026-03-13", "2026-03-15")).status).toBe(201)
    expect((await reserve(await guest("e@f.co"), "2026-03-08", "2026-03-10")).status).toBe(201)
  })

  test("when several people reserve the same nights at once, exactly one gets them", async () => {
    app = await makeTestApp()
    const guests = await Promise.all(["a@b.co", "c@d.co", "e@f.co", "g@h.co"].map(guest))
    const statuses = (await Promise.all(guests.map((c) => reserve(c)))).map((res) => res.status).sort()
    expect(statuses).toEqual([201, 409, 409, 409])
  })

  test("a refused reservation leaves nothing behind", async () => {
    app = await makeTestApp()
    await reserve(await guest("a@b.co"))
    const late = await guest("c@d.co")
    // Overlaps on the 12th only: the 13th and 14th must not stay taken.
    await reserve(late, "2026-03-12", "2026-03-15")
    expect(await (await late.fetch(`${ZENITH}/bookings`)).json()).toEqual([])
    expect((await reserve(late, "2026-03-13", "2026-03-15")).status).toBe(201)
  })

  test("an unpaid hold runs out after 15 minutes and frees the nights", async () => {
    app = await makeTestApp()
    const first = await guest("a@b.co")
    const booking = await booked(first)
    app.advance("14 minutes")
    expect((await reserve(await guest("c@d.co"))).status).toBe(409)
    app.advance("1 minute")
    expect((await reserve(await guest("e@f.co"))).status).toBe(201)
    // The access cookie lasts 15 minutes too; the web app refreshes it the same way.
    await refresh(first)
    expect(await read(first, booking.id)).toMatchObject({ status: "expired", holdExpiresAt: null, cancellable: false })
  })
})

describe("zenith: paying", () => {
  test("the test card confirms the booking and keeps only its brand and last four digits", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c)
    const res = await pay(c, booking.id)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      status: "confirmed",
      holdExpiresAt: null,
      paidWith: { brand: "visa", last4: "4242" },
      refundableCents: booking.totalCents,
    })
    // Paid nights stay taken long after the hold would have run out.
    app.advance("2 hours")
    expect((await reserve(await guest("c@d.co"))).status).toBe(409)
    await refresh(c)
    expect(await read(c, booking.id)).toMatchObject({ status: "confirmed" })
  })

  test.each([
    ["4000000000000002", 2030, "card-declined"],
    ["4000000000009995", 2030, "insufficient-funds"],
    ["4111111111111111", 2030, "not-a-test-card"],
    [GOOD, 2025, "expired-card"],
  ])("card %s expiring %i is declined: %s", async (number, expYear, reason) => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c)
    const res = await pay(c, booking.id, card(number, expYear))
    expect(res.status).toBe(402)
    expect(await res.json()).toMatchObject({ type: `${PROBLEM}payment-declined`, reason })
    expect(await read(c, booking.id)).toMatchObject({ status: "pending", paidWith: null })
  })

  test("after a decline, another card can be tried", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c)
    expect((await pay(c, booking.id, card("4000000000000002"))).status).toBe(402)
    expect((await pay(c, booking.id)).status).toBe(200)
  })

  test("a booking is paid for once", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c)
    await pay(c, booking.id)
    const again = await pay(c, booking.id)
    expect(again.status).toBe(409)
    expect(await again.json()).toMatchObject({ type: `${PROBLEM}booking-not-payable`, state: "confirmed" })
  })

  test("a hold that ran out can't be paid for", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c)
    app.advance("15 minutes")
    await refresh(c)
    const res = await pay(c, booking.id)
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ state: "expired" })
  })

  test("a malformed card is a 400, not a decline", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c)
    expect((await pay(c, booking.id, card("4242 4242 4242 4242"))).status).toBe(400)
  })
})

describe("zenith: your bookings are yours", () => {
  test("someone else's booking reads as missing, and can't be paid for or cancelled", async () => {
    app = await makeTestApp()
    const booking = await booked(await guest("a@b.co"))
    const other = await guest("c@d.co")
    for (const res of [await other.fetch(`${ZENITH}/bookings/${booking.id}`), await pay(other, booking.id), await cancel(other, booking.id)]) {
      expect(res.status).toBe(404)
      expect(await problemType(res)).toBe(`${PROBLEM}booking-not-found`)
    }
  })

  test("the list holds only your own, the latest first", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const first = await booked(c)
    app.advance("1 minute")
    const second = await booked(c, "2026-04-01", "2026-04-03")
    await booked(await guest("c@d.co"), "2026-05-01", "2026-05-03")
    const mine = (await (await c.fetch(`${ZENITH}/bookings`)).json()) as Array<Booking>
    expect(mine.map((booking) => booking.id)).toEqual([second.id, first.id])
  })
})

describe("zenith: cancelling", () => {
  test("dropping an unpaid reservation frees the nights and refunds nothing", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c)
    const res = await cancel(c, booking.id)
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({
      status: "cancelled",
      refundedCents: 0,
      holdExpiresAt: null,
      cancellable: false,
      cancelledAt: "2026-01-01T00:00:00.000Z",
    })
    expect((await reserve(await guest("c@d.co"))).status).toBe(201)
  })

  test("a week or more ahead, a paid booking is refunded in full", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c, "2026-01-08", "2026-01-10")
    await pay(c, booking.id)
    expect(await (await cancel(c, booking.id)).json()).toMatchObject({
      status: "cancelled",
      refundedCents: booking.totalCents,
      refundableCents: 0,
      paidWith: { last4: "4242" },
    })
    expect((await reserve(await guest("c@d.co"), "2026-01-08", "2026-01-10")).status).toBe(201)
  })

  test("inside a week, half comes back", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const booking = await booked(c, "2026-01-08", "2026-01-10")
    await pay(c, booking.id)
    app.advance("1 day")
    await refresh(c)
    expect(await read(c, booking.id)).toMatchObject({ refundableCents: booking.totalCents / 2, cancellable: true })
    expect(await (await cancel(c, booking.id)).json()).toMatchObject({ refundedCents: booking.totalCents / 2 })
  })

  test("once the stay has started it can't be cancelled, nor can it be cancelled twice", async () => {
    app = await makeTestApp()
    const c = await guest("a@b.co")
    const today = await booked(c, "2026-01-01", "2026-01-03")
    await pay(c, today.id)
    expect(await read(c, today.id)).toMatchObject({ cancellable: false, refundableCents: 0 })
    const started = await cancel(c, today.id)
    expect(started.status).toBe(409)
    expect(await started.json()).toMatchObject({ type: `${PROBLEM}booking-not-cancellable`, state: "confirmed" })

    const later = await booked(c, "2026-02-01", "2026-02-03")
    await cancel(c, later.id)
    expect(await (await cancel(c, later.id)).json()).toMatchObject({ state: "cancelled" })
  })
})
