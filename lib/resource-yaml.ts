function yamlScalar(value: unknown): string {
  if (typeof value === "boolean" || typeof value === "number") {
    return String(value)
  }
  const text = String(value)
  if (text.includes("\n")) {
    const indented = text
      .split("\n")
      .map((line) => `    ${line}`)
      .join("\n")
    return `|-\n${indented}`
  }
  if (
    text === "" ||
    /[:#{}[\],&*?|>!%@`]/.test(text) ||
    text !== text.trim() ||
    /^(true|false|null|yes|no|on|off)$/i.test(text)
  ) {
    return JSON.stringify(text)
  }
  return text
}

function yamlMap(value: Record<string, unknown>, indent: number): string {
  const pad = "  ".repeat(indent)
  return Object.entries(value)
    .filter(
      ([, entry]) => entry !== undefined && entry !== null && entry !== ""
    )
    .map(([key, entry]) => {
      if (entry && typeof entry === "object" && !Array.isArray(entry)) {
        return `${pad}${key}:\n${yamlMap(entry as Record<string, unknown>, indent + 1)}`
      }
      const rendered = yamlScalar(entry)
      if (rendered.startsWith("|-\n")) {
        return `${pad}${key}: ${rendered}`
      }
      return `${pad}${key}: ${rendered}`
    })
    .join("\n")
}

export function resourceYaml(
  kind: "Agent" | "Skill",
  name: string,
  spec: Record<string, unknown>
) {
  return `${yamlMap(
    {
      apiVersion: "buddy.io/v1alpha1",
      kind,
      metadata: { name },
      spec: Object.fromEntries(
        Object.entries(spec).filter(
          ([, value]) => value !== undefined && value !== null && value !== ""
        )
      ),
    },
    0
  )}\n`
}

export function agentYaml(agent: {
  name: string
  description?: string | null
  harnessId?: string | null
  modelName?: string | null
  credentialId?: string | null
  systemPrompt?: string | null
  verificationCommand?: string | null
  maxSteps?: number | null
  timeoutSeconds?: number | null
  verificationTimeoutSeconds?: number | null
  enabled?: boolean | null
}) {
  const spec: Record<string, unknown> = {}
  for (const key of [
    "description",
    "harnessId",
    "modelName",
    "credentialId",
    "systemPrompt",
    "verificationCommand",
    "maxSteps",
    "timeoutSeconds",
    "verificationTimeoutSeconds",
    "enabled",
  ] as const) {
    const value = agent[key]
    if (typeof value === "number" && value <= 0) continue
    spec[key] = value
  }
  return resourceYaml("Agent", agent.name, spec)
}
