import { test, expect } from "bun:test"
import { diffRows } from "./comparison"
import { containsCredential, initialSummary, refreshedText } from "./content"
import { normalizeTags } from "./tags"

test("diff keeps both line numbers after a replacement and insertion", () => {
  const rows = diffRows("a\nb\nc", "a\nd\ne\nc")
  expect(rows.map((r) => [r.old, r.current, r.marker])).toEqual([
    [1, 1, " "],
    [2, null, "−"],
    [null, 2, "+"],
    [null, 3, "+"],
    [3, 4, " "],
  ])
})
test("long unchanged runs collapse without losing line numbers", () => {
  const start = "unchanged\n".repeat(200)
  const rows = diffRows(start + "old", start + "new")
  expect(rows.length).toBe(6)
  expect(rows.at(-1)?.current).toBe(201)
})
test("draft preparation normalizes hashes and preserves words", () => {
  expect(normalizeTags("#Engineering, engineering, #code-review")).toEqual([
    "engineering",
    "code-review",
  ])
  expect(
    initialSummary("Review a change. " + "Other details ".repeat(60))
  ).toBe("Review a change.")
  expect(
    containsCredential({ systemPrompt: "-----BEGIN PRIVATE KEY-----" })
  ).toBe(true)
  expect(containsCredential("Review private key handling")).toBe(false)
})

test("refreshes old CRLF prompts while retaining intentional listing edits", () => {
  expect(
    refreshedText("Title\r\nBody", "Title\nBody\n", "New title\nBody")
  ).toBe("New title\nBody")
  expect(refreshedText("Custom", "Original", "Updated")).toBe("Custom")
})
