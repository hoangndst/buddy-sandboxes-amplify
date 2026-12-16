import { describe, expect, test } from "bun:test"

import { namespaceHeader } from "./namespace"

describe("namespaceHeader", () => {
  test("prefers the active namespace", () => {
    expect(namespaceHeader("team", "default")).toBe("team")
  })

  test("falls back to the home namespace", () => {
    expect(namespaceHeader(undefined, "default")).toBe("default")
  })

  test("returns empty when neither is set", () => {
    expect(namespaceHeader("  ", "")).toBe("")
  })
})
