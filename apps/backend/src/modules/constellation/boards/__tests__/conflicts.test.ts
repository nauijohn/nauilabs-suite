import { describe, expect, test } from "bun:test"
import { resolveEdit } from "../services/conflicts.ts"

const card = { title: "Ship it", description: "Soon", version: 3 }

describe("constellation: two people editing one card", () => {
  test("an edit based on the current version is applied", () => {
    expect(resolveEdit(card, { baseVersion: 3, title: "Ship it today" })).toEqual({ kind: "apply", title: "Ship it today", description: "Soon" })
  })

  test("an edit based on an old version is refused", () => {
    expect(resolveEdit(card, { baseVersion: 2, description: "Later" })).toEqual({ kind: "conflict" })
  })

  test("an edit that changes nothing is never a conflict", () => {
    expect(resolveEdit(card, { baseVersion: 1, title: "Ship it", description: "Soon" })).toEqual({ kind: "unchanged" })
    expect(resolveEdit(card, { baseVersion: 3 })).toEqual({ kind: "unchanged" })
  })
})
