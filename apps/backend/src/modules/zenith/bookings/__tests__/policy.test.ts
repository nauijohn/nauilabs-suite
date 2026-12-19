import { describe, expect, test } from "bun:test"
import { refundCents } from "../services/policy.ts"

describe("zenith cancellation policy", () => {
  test("a week or more before check-in: everything back", () => {
    expect(refundCents({ totalCents: 91_500, daysUntilCheckIn: 7 })).toBe(91_500)
    expect(refundCents({ totalCents: 91_500, daysUntilCheckIn: 60 })).toBe(91_500)
  })

  test("one to six days before: half back, rounded down to a whole cent", () => {
    expect(refundCents({ totalCents: 91_500, daysUntilCheckIn: 6 })).toBe(45_750)
    expect(refundCents({ totalCents: 91_501, daysUntilCheckIn: 1 })).toBe(45_750)
  })

  test("on the day or after: nothing", () => {
    expect(refundCents({ totalCents: 91_500, daysUntilCheckIn: 0 })).toBe(0)
    expect(refundCents({ totalCents: 91_500, daysUntilCheckIn: -2 })).toBe(0)
  })
})
