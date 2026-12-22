export type EventData = Record<string, unknown> & {
  id?: string
  key?: string
  name?: string
  text?: string
  input?: unknown
  output?: unknown
  error?: string
  status?: string
  is_error?: boolean
  delta?: boolean
  final?: boolean
  done?: boolean
  request_id?: string
  kind?: string
  prompt?: string
  entries?: Array<{ content: string; status: string }>
}

export type Frame = { seq: number; type: string; data: EventData }

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}

const firstString = (...values: unknown[]) =>
  values.find((value): value is string => typeof value === "string")

export function parseFrame(value: string): Frame | null {
  try {
    const parsed = record(JSON.parse(value))
    const data = parsed.data
    if (
      !Number.isSafeInteger(parsed.seq) ||
      typeof parsed.type !== "string" ||
      !data ||
      typeof data !== "object" ||
      Array.isArray(data)
    ) {
      return null
    }
    return {
      seq: parsed.seq as number,
      type: parsed.type,
      data: data as EventData,
    }
  } catch {
    return null
  }
}

export function eventText(value: unknown): string {
  if (typeof value === "string") return value
  if (Array.isArray(value)) return value.map(eventText).join("\n")
  const item = record(value)
  if (typeof item.text === "string") return item.text
  if (item.content !== undefined) return eventText(item.content)
  return value === undefined ? "" : (JSON.stringify(value, null, 2) ?? "")
}

function normalize(frame: Frame): Frame {
  const data = frame.data
  const item = record(data.item)
  const content = record(data.content)
  const steps = data.entries ?? data.plan ?? data.steps
  const normalized: EventData = {
    ...data,
    id: firstString(
      data.id,
      data.tool_call_id,
      data.tool_use_id,
      data.toolCallId,
      data.itemId,
      data.call_id,
      item.id
    ),
    name: firstString(
      data.name,
      data.title,
      data.tool,
      item.name,
      data.command
    ),
    text: firstString(
      data.text,
      typeof data.delta === "string" ? data.delta : undefined,
      content.text
    ),
    input: data.input ?? data.rawInput ?? item.input ?? data.command,
    output:
      data.output ??
      data.rawOutput ??
      data.aggregatedOutput ??
      (frame.type === "tool_result" && typeof data.delta === "string"
        ? data.delta
        : undefined) ??
      (frame.type === "tool_result" ? (data.content ?? data.text) : undefined),
    is_error:
      data.is_error === true ||
      data.isError === true ||
      data.status === "failed" ||
      (typeof data.exitCode === "number" && data.exitCode !== 0),
    entries: Array.isArray(steps)
      ? steps.map((value) => {
          const step = record(value)
          return {
            content: String(step.content ?? step.step ?? step.title ?? ""),
            status: String(step.status ?? "pending"),
          }
        })
      : undefined,
  }
  if (
    !normalized.text &&
    ["message", "reasoning"].includes(frame.type) &&
    data.content
  ) {
    normalized.text = eventText(data.content)
  }
  if (typeof data.delta === "string") normalized.delta = true
  return { ...frame, data: normalized }
}

export function foldEvent(rows: Map<string, Frame>, raw: Frame) {
  const frame = normalize(raw)
  const { seq, type, data } = frame
  const tool = type === "tool_call" || type === "tool_result"
  const textPart = type === "message" || type === "reasoning"
  const last = [...rows.entries()].at(-1)
  const key =
    (typeof data.key === "string" && data.key) ||
    (tool && data.id ? `tool:${data.id}` : undefined) ||
    (type === "file_change" && (data.path || data.id)
      ? `file:${String(data.path || data.id)}`
      : undefined) ||
    (textPart && data.id ? `${type}:${data.id}` : undefined) ||
    (textPart && last?.[1].type === type && !last[1].data.id
      ? last[0]
      : undefined) ||
    (["plan", "usage", "status"].includes(type) ? type : String(seq))
  const previous = rows.get(key)?.data
  if (previous && tool) {
    const merged = { ...previous }
    for (const [name, value] of Object.entries(data)) {
      if (value !== undefined) merged[name] = value
    }
    if (type === "tool_result") {
      merged.output =
        data.delta === true
          ? eventText(previous.output ?? "") + eventText(data.output ?? "")
          : (data.output ?? previous.output)
      merged.status = data.status ?? (data.delta ? "running" : "completed")
      merged.is_error = previous.is_error === true || data.is_error === true
    }
    rows.set(key, { ...frame, type: "tool_call", data: merged })
    return
  }
  if (previous && textPart) {
    rows.set(key, {
      ...frame,
      data: {
        ...previous,
        ...data,
        text: data.final
          ? data.text || previous.text
          : (previous.text ?? "") + (data.text ?? ""),
      },
    })
    return
  }
  rows.set(
    key,
    tool
      ? {
          ...frame,
          type: "tool_call",
          data: {
            ...data,
            status:
              type === "tool_result"
                ? data.delta
                  ? "running"
                  : "completed"
                : data.status,
          },
        }
      : frame
  )
}
