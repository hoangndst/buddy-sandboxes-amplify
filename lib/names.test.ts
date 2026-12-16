import { describe, expect, test } from "bun:test"

import { resourceId, sandboxName } from "./names"

describe("names", () => {
  test("accepts a dns sandbox name", () => {
    expect(sandboxName.parse("task-runner")).toBe("task-runner")
  })

  test("rejects uppercase sandbox names", () => {
    expect(sandboxName.safeParse("Task").success).toBe(false)
  })

  test("accepts a uuid resource id", () => {
    expect(
      resourceId.safeParse("6f1e9c2a-1b2c-4d5e-8f90-aabbccddeeff").success
    ).toBe(true)
  })
})
