import { describe, expect, test } from "bun:test"

import { canEditAgent } from "@/lib/agent-authorization"

describe("agent edit authorization", () => {
  test("platform admins can edit agents across ownership scopes", () => {
    expect(
      canEditAgent({
        platformRole: "admin",
        ownerKind: "platform",
        ownerNamespace: "other",
      })
    ).toBe(true)
  })

  test("non-admins cannot edit platform-owned agents", () => {
    expect(
      canEditAgent({
        platformRole: "user",
        namespaceRole: "owner",
        activeNamespace: "team-a",
        ownerKind: "platform",
        ownerNamespace: "team-a",
      })
    ).toBe(false)
  })

  test("namespace agents require an owner or admin in the active namespace", () => {
    const input = {
      platformRole: "user",
      activeNamespace: "team-a",
      ownerKind: "namespace",
      ownerNamespace: "team-a",
    }
    expect(canEditAgent({ ...input, namespaceRole: "owner" })).toBe(true)
    expect(canEditAgent({ ...input, namespaceRole: "admin" })).toBe(true)
    expect(canEditAgent({ ...input, namespaceRole: "member" })).toBe(false)
  })

  test("namespace mismatch and missing active namespace deny access", () => {
    expect(
      canEditAgent({
        namespaceRole: "owner",
        activeNamespace: "team-a",
        ownerKind: "namespace",
        ownerNamespace: "team-b",
      })
    ).toBe(false)
    expect(
      canEditAgent({
        namespaceRole: "owner",
        ownerKind: "namespace",
        ownerNamespace: "team-a",
      })
    ).toBe(false)
  })

  test("personal agents are limited to the active namespace", () => {
    const input = { ownerKind: "user", ownerNamespace: "team-a" }
    expect(canEditAgent({ ...input, activeNamespace: "team-a" })).toBe(true)
    expect(canEditAgent({ ...input, activeNamespace: "team-b" })).toBe(false)
  })
})
