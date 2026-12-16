export function namespaceHeader(active?: string, home?: string) {
  return (active ?? home ?? "").trim()
}
