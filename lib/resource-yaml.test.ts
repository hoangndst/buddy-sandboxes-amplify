import { describe, expect, test } from "bun:test"

import { resourceYaml } from "@/lib/resource-yaml"

describe("resource YAML export", () => {
  test("exports a YAML-compatible JSON document and omits empty fields", () => {
    const document = JSON.parse(
      resourceYaml("Skill", "review", {
        content: "Review changes",
        description: "",
        enabled: true,
        unused: undefined,
      })
    )

    expect(document).toEqual({
      apiVersion: "buddy.io/v1alpha1",
      kind: "Skill",
      metadata: { name: "review" },
      spec: { content: "Review changes", enabled: true },
    })
  })
})
