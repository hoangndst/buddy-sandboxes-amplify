import type { EventData } from "@/lib/execution-events"

export type ElicitationField = {
  key: string
  label: string
  description?: string
  type: "string" | "number" | "integer" | "boolean"
  options: Array<{ value: string; label: string; rawValue: unknown }>
  required: boolean
}

function choices(values: unknown[]) {
  return values.map((value, index) => {
    const item =
      typeof value === "object" && value !== null
        ? (value as Record<string, unknown>)
        : undefined
    const rawValue = item
      ? (item.value ?? item.optionId ?? item.id ?? value)
      : value
    const optionValue =
      typeof rawValue === "string" ||
      typeof rawValue === "number" ||
      typeof rawValue === "boolean"
        ? String(rawValue)
        : String(index)
    const label = item
      ? String(item.label ?? item.name ?? optionValue)
      : typeof value === "string" ||
          typeof value === "number" ||
          typeof value === "boolean"
        ? String(value)
        : String(index + 1)
    return { value: optionValue, label, rawValue }
  })
}

export function elicitationFields(request: EventData): ElicitationField[] {
  const schema = (request.requestedSchema ??
    request.requested_schema ??
    {}) as {
    properties?: Record<
      string,
      { type?: string; title?: string; description?: string; enum?: unknown[] }
    >
    required?: string[]
  }
  if (!schema.properties || typeof schema.properties !== "object") {
    return [
      {
        key: "answer",
        label: "Answer",
        type: "string",
        options: choices(Array.isArray(request.options) ? request.options : []),
        required: true,
      },
    ]
  }
  const required = new Set(
    Array.isArray(schema.required) ? schema.required : []
  )
  return Object.entries(schema.properties).map(([key, property]) => {
    const type = ["number", "integer", "boolean"].includes(property?.type ?? "")
      ? (property.type as ElicitationField["type"])
      : "string"
    const rawOptions = Array.isArray(property?.enum) ? property.enum : []
    return {
      key,
      label: property?.title ?? key,
      description: property?.description,
      type,
      options:
        rawOptions.length > 0
          ? choices(rawOptions)
          : type === "boolean"
            ? [
                { value: "true", label: "Yes", rawValue: true },
                { value: "false", label: "No", rawValue: false },
              ]
            : [],
      required: required.has(key),
    }
  })
}

export function coerceElicitationAnswers(
  fields: ElicitationField[],
  raw: Record<string, string>
): { answers: Record<string, unknown>; error?: string } {
  const answers: Record<string, unknown> = {}
  for (const field of fields) {
    const value = raw[field.key] ?? ""
    const trimmed = value.trim()
    if (!trimmed) {
      if (field.required)
        return { answers, error: `${field.label} is required.` }
      continue
    }
    const option = field.options.find((item) => item.value === value)
    if (option) {
      answers[field.key] = option.rawValue
      continue
    }
    if (field.type === "integer") {
      const number = Number(trimmed)
      if (!Number.isInteger(number)) {
        return { answers, error: `${field.label} must be an integer.` }
      }
      answers[field.key] = number
    } else if (field.type === "number") {
      const number = Number(trimmed)
      if (!Number.isFinite(number)) {
        return { answers, error: `${field.label} must be a valid number.` }
      }
      answers[field.key] = number
    } else if (field.type === "boolean") {
      if (trimmed !== "true" && trimmed !== "false") {
        return { answers, error: `${field.label} must be true or false.` }
      }
      answers[field.key] = trimmed === "true"
    } else {
      answers[field.key] = value
    }
  }
  return { answers }
}
