import { describe, expect, test } from "bun:test"

import { coerceElicitationAnswers, elicitationFields } from "@/lib/elicitation"

describe("execution input questions", () => {
  test("coerces required numeric and enum answers", () => {
    const fields = elicitationFields({
      requestedSchema: {
        properties: {
          count: { type: "integer", title: "Count" },
          choice: { enum: ["one", "two"] },
        },
        required: ["count", "choice"],
      },
    })

    expect(
      coerceElicitationAnswers(fields, { count: "2", choice: "two" })
    ).toEqual({
      answers: { count: 2, choice: "two" },
    })
    expect(
      coerceElicitationAnswers(fields, { count: "2.5", choice: "one" }).error
    ).toBe("Count must be an integer.")
  })
})
