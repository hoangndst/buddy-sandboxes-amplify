import { describe, expect, test } from "bun:test"

import { buddyOrigin } from "./origin"

describe("buddyOrigin", () => {
  test("requires BUDDY_API_URL", () => {
    expect(() => buddyOrigin({})).toThrow("BUDDY_API_URL is required")
  })

  test("drops a trailing slash", () => {
    expect(buddyOrigin({ BUDDY_API_URL: "https://api.example.com/" })).toBe(
      "https://api.example.com"
    )
  })
})
