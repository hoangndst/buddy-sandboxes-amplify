import { describe, expect, test } from "bun:test"

import { sortAgentsByRecentThread } from "@/lib/agent-order"

describe("thread agent order", () => {
  test("puts the most recently used agent first and sorts ties by name", () => {
    const agents = [
      { id: "old", name: "Older" },
      { id: "beta", name: "Beta" },
      { id: "alpha", name: "Alpha" },
    ]
    const threads = [
      { agentId: "old", updatedAt: "2025-01-01T00:00:00Z" },
      { agentId: "beta", updatedAt: "2025-03-01T00:00:00Z" },
      { agentId: "alpha", updatedAt: "2025-03-01T00:00:00Z" },
    ]

    expect(
      sortAgentsByRecentThread(agents, threads).map(({ id }) => id)
    ).toEqual(["alpha", "beta", "old"])
  })

  test("keeps agents with no valid thread date in name order", () => {
    const agents = [
      { id: "z", name: "Zulu" },
      { id: "a", name: "Alpha" },
    ]

    expect(
      sortAgentsByRecentThread(agents, [
        { agentId: "z", updatedAt: "not a date" },
      ]).map(({ id }) => id)
    ).toEqual(["a", "z"])
  })
})
