import { describe, expect, test } from "bun:test"

import {
  marketplaceDraftInputSchema,
  marketplaceDraftRecordSchema,
} from "@/lib/marketplace/schemas"

const validDraft = {
  name: "Code review",
  summary: "Review changes for correctness and risks.",
  description: "A focused review profile.",
  tags: ["engineering", "code-review"],
  harnessIds: ["codex"],
  modelName: null,
  systemPrompt: "Review the change and report actionable findings.",
  maxSteps: 30,
  timeoutSeconds: 1800,
  version: "1.0.0",
  releaseNotes: "Initial release.",
}

describe("marketplace draft input", () => {
  test("accepts the explicitly writable profile fields", () => {
    expect(marketplaceDraftInputSchema.parse(validDraft)).toEqual(validDraft)
  })

  test("rejects server-owned and lifecycle fields", () => {
    expect(
      marketplaceDraftInputSchema.safeParse({
        ...validDraft,
        status: "published",
        createdBy: "attacker",
        slug: "claimed-name",
      }).success
    ).toBe(false)
  })

  test("rejects summaries outside the database limit", () => {
    expect(
      marketplaceDraftInputSchema.safeParse({
        ...validDraft,
        summary: "x".repeat(241),
      }).success
    ).toBe(false)
  })
})

describe("marketplace draft reads", () => {
  const row = {
    id: "7b549e7e-0ca9-4f14-a063-b7d8fe45b4aa",
    slug: "code-review",
    status: "draft",
    revision: 1,
    source_agent_id: "agent-1",
    source_namespace: "team",
    source_agent_updated_at: "2026-12-14T02:57:32.925391+00:00",
    source_snapshot: {},
    created_by: "owner",
    updated_by: "owner",
    publisher_name: "Owner",
    name: validDraft.name,
    summary: validDraft.summary,
    description: validDraft.description,
    tags: validDraft.tags,
    harness_ids: validDraft.harnessIds,
    model_name: validDraft.modelName,
    system_prompt: validDraft.systemPrompt,
    max_steps: validDraft.maxSteps,
    timeout_seconds: validDraft.timeoutSeconds,
    version: validDraft.version,
    release_notes: validDraft.releaseNotes,
    created_at: "2026-12-16T21:38:14.237345+00:00",
    updated_at: "2026-12-16T21:38:14.237345+00:00",
  }

  test("reads Amplify timestamps without losing fractional seconds", () => {
    const rows = [
      row,
      {
        ...row,
        source_agent_updated_at: null,
        created_at: "2026-12-16T21:38:14Z",
        updated_at: "2026-12-16T15:38:14-06:00",
      },
    ]
    expect(marketplaceDraftRecordSchema.array().parse(rows)).toEqual(rows)
  })

  test("rejects invalid dates and missing time zones", () => {
    for (const timestamp of ["2026-12-16T21:38:14", "2026-02-30T12:00:00Z"]) {
      expect(
        marketplaceDraftRecordSchema.safeParse({
          ...row,
          updated_at: timestamp,
        }).success
      ).toBe(false)
    }
  })
})
