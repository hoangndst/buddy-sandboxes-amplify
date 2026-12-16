import { diffArrays } from "diff"
import type { z } from "zod"
import type { agentSchema } from "@/lib/schemas"

export function sourceChanges(
  snapshot: Record<string, unknown>,
  agent: z.infer<typeof agentSchema>
) {
  const fields = [
    ["name", "Name"],
    ["description", "Description"],
    ["systemPrompt", "System instructions"],
    ["harnessId", "Runtime"],
    ["modelName", "Model"],
    ["maxSteps", "Maximum steps"],
    ["timeoutSeconds", "Timeout (seconds)"],
  ] as const
  return fields
    .map(([key, label]) => ({
      label,
      before: String(snapshot[key] ?? ""),
      after: String(agent[key] ?? ""),
    }))
    .filter(({ before, after }) => before !== after)
}

export function diffRows(before: string, after: string, expanded = false) {
  const split = (value: string) =>
    value ? value.replace(/\r\n/g, "\n").split("\n") : []
  const left = split(before),
    right = split(after)
  const chunks = diffArrays(left, right, { maxEditLength: 512 }) ?? [
    { removed: true, added: false, value: left },
    { removed: false, added: true, value: right },
  ]
  let oldLine = 0,
    newLine = 0
  return chunks.flatMap((chunk, i) => {
    const rows = chunk.value.map((text) => ({
      text,
      old: chunk.added ? null : ++oldLine,
      current: chunk.removed ? null : ++newLine,
      marker: chunk.added ? "+" : chunk.removed ? "−" : " ",
    }))
    if (expanded || chunk.added || chunk.removed || rows.length <= 7)
      return rows
    const start = i === 0 ? 0 : 3,
      end = i === chunks.length - 1 ? 0 : 3
    return [
      ...rows.slice(0, start),
      {
        text: rows.length - start - end + " unchanged lines",
        old: null,
        current: null,
        marker: "…",
      },
      ...rows.slice(rows.length - end),
    ]
  })
}
