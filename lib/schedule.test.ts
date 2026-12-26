import { describe, expect, test } from "bun:test"

import { describeCron, presetForCron } from "./schedule"

describe("describeCron", () => {
  test("labels presets", () => {
    expect(describeCron("0 * * * *")).toBe("Hourly")
    expect(describeCron("0 9 * * *")).toBe("Daily at 09:00")
    expect(describeCron("0 9 * * 1-5")).toBe("Weekdays at 09:00")
  })

  test("describes common custom expressions", () => {
    expect(describeCron("30 18 * * *")).toBe("Daily at 18:30")
    expect(describeCron("0 8 * * 1-5")).toBe("Weekdays at 08:00")
    expect(describeCron("0 9 1 * *")).toBe("Monthly on day 1 at 09:00")
  })
})

describe("presetForCron", () => {
  test("falls back to custom", () => {
    expect(presetForCron("0 9 * * *")).toBe("daily")
    expect(presetForCron("15 7 * * *")).toBe("custom")
  })
})
