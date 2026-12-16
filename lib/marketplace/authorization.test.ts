import { describe, expect, test } from "bun:test"

import {
  canManageMarketplaceNamespace,
  canPublishMarketplaceAgent,
} from "@/lib/marketplace/authorization"

describe("marketplace namespace authorization", () => {
  test("allows the active namespace owner and admin", () => {
    expect(
      canManageMarketplaceNamespace(
        {
          activeNamespace: "team-a",
          activeNamespaceRole: "owner",
        },
        "team-a"
      )
    ).toBe(true)
    expect(
      canManageMarketplaceNamespace(
        {
          namespace: "team-a",
          activeNamespaceRole: "admin",
        },
        "team-a"
      )
    ).toBe(true)
  })

  test("does not treat a platform admin or namespace member as a namespace admin", () => {
    expect(
      canManageMarketplaceNamespace(
        {
          activeNamespace: "team-a",
          activeNamespaceRole: "member",
        },
        "team-a"
      )
    ).toBe(false)
  })

  test("prevents managing a listing outside the active namespace", () => {
    expect(
      canManageMarketplaceNamespace(
        {
          activeNamespace: "team-a",
          activeNamespaceRole: "owner",
        },
        "team-b"
      )
    ).toBe(false)
  })
})

test("requires a namespace-owned source and matching namespace role even for system admins", () => {
  const actor = {
    role: "admin",
    activeNamespace: "team",
    activeNamespaceRole: "owner",
  }
  const agent = { ownerKind: "namespace", ownerNamespace: "team" }
  expect(canPublishMarketplaceAgent(actor, agent)).toBe(true)
  expect(
    canPublishMarketplaceAgent(
      { ...actor, activeNamespaceRole: "member" },
      agent
    )
  ).toBe(false)
  expect(
    canPublishMarketplaceAgent(actor, { ...agent, ownerKind: "platform" })
  ).toBe(false)
  for (const ownerNamespace of ["other", "", undefined]) {
    expect(
      canPublishMarketplaceAgent(actor, { ...agent, ownerNamespace })
    ).toBe(false)
  }
})
