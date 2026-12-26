import { describe, expect, test } from "bun:test"

import { atHardLimit, parseQuantity, usagePercent } from "./k8s-quantity"

describe("parseQuantity", () => {
  test("parses cpu and memory quantities", () => {
    expect(parseQuantity("500m")).toBe(0.5)
    expect(parseQuantity("2")).toBe(2)
    expect(parseQuantity("1Gi")).toBe(1024 ** 3)
  })
})

describe("usagePercent", () => {
  test("rounds utilization and caps at 100", () => {
    expect(usagePercent("1", "4")).toBe(25)
    expect(usagePercent("8", "4")).toBe(100)
    expect(usagePercent("1", "0")).toBeNull()
  })
})

describe("atHardLimit", () => {
  test("detects usage at the hard limit", () => {
    expect(atHardLimit("4", "4")).toBe(true)
    expect(atHardLimit("3", "4")).toBe(false)
  })
})
