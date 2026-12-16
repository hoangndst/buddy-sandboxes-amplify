import { describe, expect, test } from "bun:test"

import { canSuspendSandbox } from "./sandbox"

describe("canSuspendSandbox", () => {
  test("ephemeral sandboxes cannot suspend", () => {
    expect(
      canSuspendSandbox({
        workspace: { ephemeral: true, mountPath: "/workspace" },
      })
    ).toBe(false)
  })

  test("a writable volume claim can suspend", () => {
    expect(
      canSuspendSandbox({
        workspace: {
          ephemeral: false,
          persistentVolumeClaim: { claimName: "workspace" },
        },
      })
    ).toBe(true)
  })

  test("a read-only volume claim cannot suspend", () => {
    expect(
      canSuspendSandbox({
        workspace: {
          ephemeral: false,
          persistentVolumeClaim: { claimName: "workspace", readOnly: true },
        },
      })
    ).toBe(false)
  })

  test("a non-ephemeral workspace can suspend", () => {
    expect(
      canSuspendSandbox({
        workspace: { ephemeral: false, mountPath: "/workspace" },
      })
    ).toBe(true)
  })

  test("a writable workspace reference can suspend", () => {
    expect(canSuspendSandbox({ workspaceRef: "notes" })).toBe(true)
  })

  test("a read-only effective workspace cannot suspend", () => {
    expect(
      canSuspendSandbox({
        workspaceRef: "notes",
        effectiveWorkspace: { readOnly: true },
      })
    ).toBe(false)
  })
})
