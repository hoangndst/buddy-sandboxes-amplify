function isHtmlText(text: string) {
  const trimmed = text.trimStart().toLowerCase()
  return (
    trimmed.startsWith("<!doctype") ||
    trimmed.startsWith("<html") ||
    trimmed.startsWith("<head") ||
    trimmed.startsWith("<body") ||
    /^<(?:div|h[1-6]|p|pre|title|meta|script|style)\b/i.test(trimmed)
  )
}

export function parseBuddyErrorText(rawText: string, status?: number) {
  if (isHtmlText(rawText)) {
    return status
      ? `Upstream gateway error (HTTP ${status})`
      : "Unexpected HTML response from gateway"
  }

  const trimmed = rawText.trim()
  if (!trimmed) {
    return status ? `Request failed (HTTP ${status})` : "Request failed"
  }

  try {
    const parsed = JSON.parse(trimmed) as {
      error?: unknown
      message?: unknown
      detail?: unknown
    }
    if (parsed && typeof parsed === "object") {
      for (const value of [parsed.error, parsed.message, parsed.detail]) {
        if (typeof value === "string" && value.trim()) {
          const candidate = value.trim()
          if (isHtmlText(candidate)) {
            return status
              ? `Upstream gateway error (HTTP ${status})`
              : "Request failed"
          }
          return candidate
        }
      }
    }
  } catch {
    // The API sometimes returns plain text.
  }

  return trimmed
}
