/** Catch common accidental credential pastes before storing a snapshot. */
export function containsCredential(value: unknown): boolean {
  return /-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\b(?:gh[pousr]_|github_pat_|sk-)[A-Za-z0-9_-]{20,}|\bBearer\s+[A-Za-z0-9._~-]{20,}/i.test(
    JSON.stringify(value)
  )
}

export function initialSummary(description: string) {
  const text = description.trim().replace(/\s+/g, " ")
  if (text.length <= 240) return text
  const excerpt = text.slice(0, 239)
  const sentence = excerpt.match(/^.*?[.!?](?=\s)/)?.[0]
  return (
    sentence ??
    excerpt.replace(/\s+\S*$/, "").replace(/[\uD800-\uDBFF]$/, "") + "…"
  )
}

export function normalizeText(value: string) {
  return value.replace(/\r\n?/g, "\n").trim()
}

/** Keep intentional listing edits when refreshing a published source. */
export function refreshedText(
  saved: string,
  previous: unknown,
  current: string
) {
  return typeof previous === "string" &&
    normalizeText(previous) === normalizeText(saved)
    ? normalizeText(current)
    : normalizeText(saved)
}
