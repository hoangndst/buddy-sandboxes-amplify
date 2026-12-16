export type Choice = {
  value: string
  label: string
}

export const builtinHarnessChoices: Choice[] = [
  { value: "codex", label: "Codex" },
  { value: "claude-code", label: "Claude Code" },
  { value: "opencode", label: "OpenCode" },
  { value: "hermes", label: "Hermes" },
  { value: "shell", label: "Shell" },
]

export function choiceLabel(name: string, detail?: string | null) {
  const extra = detail?.trim()
  return extra ? `${name} (${extra})` : name
}
