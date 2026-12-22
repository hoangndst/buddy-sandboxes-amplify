import { describe, expect, test } from "bun:test"

import { eventText, foldEvent, parseFrame } from "@/lib/execution-events"

describe("execution event stream", () => {
  test("rejects malformed frames", () => {
    expect(parseFrame("nope")).toBeNull()
    expect(parseFrame('{"seq":1,"type":"message","data":[]}')).toBeNull()
  })

  test("folds tool output deltas into their call", () => {
    const rows = new Map()
    foldEvent(rows, {
      seq: 1,
      type: "tool_call",
      data: { id: "call-1", name: "shell", input: { command: "ls" } },
    })
    foldEvent(rows, {
      seq: 2,
      type: "tool_result",
      data: { id: "call-1", delta: "first" },
    })
    foldEvent(rows, {
      seq: 3,
      type: "tool_result",
      data: { id: "call-1", delta: " second" },
    })

    expect([...rows.values()]).toMatchObject([
      {
        type: "tool_call",
        data: { name: "shell", output: "first second", status: "running" },
      },
    ])
  })

  test("joins text deltas and replaces them with the final snapshot", () => {
    const rows = new Map()
    foldEvent(rows, { seq: 1, type: "message", data: { text: "Hel" } })
    foldEvent(rows, { seq: 2, type: "message", data: { text: "lo" } })
    foldEvent(rows, {
      seq: 3,
      type: "message",
      data: { text: "Hello", final: true },
    })

    expect([...rows.values()]).toMatchObject([
      { type: "message", data: { text: "Hello", final: true } },
    ])
  })

  test("preserves whitespace-only message chunks", () => {
    const rows = new Map()
    for (const [seq, text] of [
      [1, "Checks run"],
      [2, "\n\n"],
      [3, "passed for"],
      [4, " "],
      [5, "18 posts"],
    ] as const) {
      foldEvent(rows, {
        seq,
        type: "message",
        data: { content: { type: "text", text } },
      })
    }

    expect([...rows.values()]).toMatchObject([
      {
        type: "message",
        data: { text: "Checks run\n\npassed for 18 posts" },
      },
    ])
    expect(eventText({ type: "text", text: "\n" })).toBe("\n")
    expect(eventText({ content: { type: "text", text: " " } })).toBe(" ")
    expect(eventText(null)).toBe("null")
    expect(eventText(undefined)).toBe("")
  })

  test("folds streamed Markdown whitespace without leaking event objects", () => {
    const chunks = [
      "Showcase run complete",
      "\n\n",
      "| Component | File | Status |",
      "\n",
      "| --- | --- | --- |",
      "\n",
      "| Calc |",
      " ",
      "`ops.py`",
      " ",
      "| Pass |",
      "\n\n",
      "```python",
      "\n",
      "from calc import add, div, mean",
      "\n\n",
      "print(add(1, 2))",
      "\n",
      "```",
    ]
    const rows = new Map()
    chunks.forEach((text, index) => {
      foldEvent(rows, {
        seq: index + 1,
        type: "message",
        data: { content: { type: "text", text } },
      })
    })

    expect([...rows.values()]).toMatchObject([
      { type: "message", data: { text: chunks.join("") } },
    ])
    expect(eventText([...rows.values()][0].data.text)).not.toContain(
      '"type": "text"'
    )

    const reasoning = new Map()
    for (const [seq, text] of [
      [1, "Checking "],
      [2, " "],
      [3, "files"],
    ] as const) {
      foldEvent(reasoning, {
        seq,
        type: "reasoning",
        data: { content: { type: "text", text } },
      })
    }
    expect([...reasoning.values()]).toMatchObject([
      { type: "reasoning", data: { text: "Checking  files" } },
    ])
  })

  test("keeps streamed text when the final snapshot is empty", () => {
    const rows = new Map()
    foldEvent(rows, { seq: 1, type: "message", data: { text: "Hello " } })
    foldEvent(rows, { seq: 2, type: "message", data: { text: "world" } })
    foldEvent(rows, {
      seq: 3,
      type: "message",
      data: { final: true, text: "" },
    })

    expect([...rows.values()]).toMatchObject([
      { type: "message", data: { text: "Hello world" } },
    ])
  })
})
