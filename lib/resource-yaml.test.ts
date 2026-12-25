import { describe, expect, test } from "bun:test"

import { agentYaml, resourceYaml } from "@/lib/resource-yaml"

describe("resource YAML export", () => {
  test("exports a YAML document and omits empty fields", () => {
    const document = resourceYaml("Skill", "review", {
      content: "Review changes",
      description: "",
      enabled: true,
      unused: undefined,
    })

    expect(document).toContain("apiVersion: buddy.io/v1alpha1")
    expect(document).toContain("kind: Skill")
    expect(document).toContain("name: review")
    expect(document).toContain("content: Review changes")
    expect(document).toContain("enabled: true")
    expect(document).not.toContain("description:")
    expect(document).not.toContain("unused:")
  })

  test("exports agent configuration as YAML", () => {
    const document = agentYaml({
      name: "reviewer",
      harnessId: "codex",
      enabled: true,
      systemPrompt: "Check the diff\nand tests",
    })
    expect(document).toContain("kind: Agent")
    expect(document).toContain("harnessId: codex")
    expect(document).toContain("systemPrompt: |-")
  })
})
