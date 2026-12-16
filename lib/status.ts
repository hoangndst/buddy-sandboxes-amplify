export function statusVariant(value?: string) {
  const normalized = (value ?? "").toLowerCase()
  if (
    normalized === "running" ||
    normalized === "succeeded" ||
    normalized === "ready" ||
    normalized === "enabled" ||
    normalized === "active"
  ) {
    return "secondary" as const
  }
  if (normalized.includes("fail") || normalized === "error")
    return "destructive" as const
  return "outline" as const
}
