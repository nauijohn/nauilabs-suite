import { describe, expect, test } from "bun:test"
import { checkRange, dayNumber, daysUntil, isoDateAt, nightsOf } from "../dates.ts"

describe("zenith dates", () => {
  test("a real day has a day number; an impossible one doesn't", () => {
    expect(dayNumber("1970-01-02")).toBe(1)
    expect(dayNumber("2026-02-31")).toBeNull()
    expect(dayNumber("2026-13-01")).toBeNull()
    expect(dayNumber("2028-02-29")).not.toBeNull()
  })

  test("the nights of a stay stop the night before check-out", () => {
    expect(nightsOf("2026-02-27", "2026-03-02")).toEqual(["2026-02-27", "2026-02-28", "2026-03-01"])
    expect(nightsOf("2026-03-02", "2026-03-02")).toEqual([])
  })

  test("the date at an instant is the UTC one", () => {
    expect(isoDateAt(Date.UTC(2026, 0, 1, 23, 59))).toBe("2026-01-01")
  })

  test("days until a date go negative once it has passed", () => {
    expect(daysUntil("2026-01-08", "2026-01-01")).toBe(7)
    expect(daysUntil("2025-12-31", "2026-01-01")).toBe(-1)
  })

  describe("checkRange", () => {
    const today = "2026-01-01"
    test("counts the nights of a bookable range, check-in today included", () => {
      expect(checkRange("2026-01-01", "2026-01-04", today)).toEqual({ ok: true, nights: 3 })
    })
    test.each([
      ["2026-02-31", "2026-03-02", "not-a-date"],
      ["2026-01-05", "2026-01-05", "out-before-in"],
      ["2026-01-05", "2026-01-03", "out-before-in"],
      ["2025-12-31", "2026-01-02", "in-the-past"],
      ["2026-02-01", "2026-03-02", "too-long"],
      ["2026-12-30", "2027-01-03", "too-far-ahead"],
    ])("%s to %s is refused as %s", (checkIn, checkOut, reason) => {
      expect(checkRange(checkIn, checkOut, today)).toEqual({ ok: false, reason })
    })
    test("28 nights is the longest stay", () => {
      expect(checkRange("2026-02-01", "2026-03-01", today)).toEqual({ ok: true, nights: 28 })
    })
  })
})
