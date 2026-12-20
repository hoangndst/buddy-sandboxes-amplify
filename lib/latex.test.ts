import { describe, expect, test } from "bun:test"

import { normalizeLatexDelimiters } from "@/lib/latex"

describe("LaTeX markdown delimiters", () => {
  test("normalizes inline and display math", () => {
    expect(normalizeLatexDelimiters("Use \\(x^2\\) and \\[y=3\\].")).toBe(
      "Use $x^2$ and \n$$\ny=3\n$$\n."
    )
  })

  test("leaves code examples untouched", () => {
    const markdown = "`\\(x\\)`\n\n```tex\n\\[y\\]\n```"
    expect(normalizeLatexDelimiters(markdown)).toBe(markdown)
  })
})
