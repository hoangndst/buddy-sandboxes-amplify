import { describe, expect, test } from "bun:test"

import {
  describeCron,
  formatRunDuration,
  formatScheduleDateTime,
  presetForCron,
  resolveScheduleTimeZone,
} from "./schedule"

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

describe("resolveScheduleTimeZone", () => {
  test("falls back to UTC for missing or invalid zones", () => {
    expect(resolveScheduleTimeZone("")).toBe("UTC")
    expect(resolveScheduleTimeZone("Not/AZone")).toBe("UTC")
    expect(resolveScheduleTimeZone("America/Chicago")).toBe("America/Chicago")
  })
})

describe("formatScheduleDateTime", () => {
  test("formats in the schedule timezone", () => {
    expect(formatScheduleDateTime("2026-12-26T18:00:00Z", "UTC")).toContain(
      "Dec 26, 2026"
    )
    expect(formatScheduleDateTime("2026-12-26T18:00:00Z", "UTC")).toContain(
      "UTC"
    )
    expect(formatScheduleDateTime("", "UTC")).toBe("")
  })
})

describe("formatRunDuration", () => {
  test("labels active runs and completed durations", () => {
    expect(formatRunDuration("2026-12-26T18:00:00Z", null, "running")).toBe(
      "In progress"
    )
    expect(formatRunDuration("2026-12-26T18:00:00Z", null, "failed")).toBe("")
    expect(
      formatRunDuration("2026-12-26T18:00:00Z", "2026-12-26T18:01:05Z")
    ).toBe("1m 5s")
  })
})
