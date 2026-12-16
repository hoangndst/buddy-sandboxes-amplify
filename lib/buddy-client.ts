import { parseBuddyErrorText } from "@/lib/buddy-error-text"

const pendingGets = new Map<string, Promise<Response>>()
let namespaceGeneration = 0

export function invalidatePendingGetsForNamespaceChange() {
  namespaceGeneration += 1
}

export async function buddyClient(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers)
  if (
    init?.body &&
    !headers.has("Content-Type") &&
    !(init.body instanceof Blob)
  ) {
    headers.set("Content-Type", "application/json")
  }
  const url = `/api/buddy/${path.replace(/^\//, "")}`
  const method = (init?.method ?? "GET").toUpperCase()
  if (method !== "GET" || init?.signal) {
    return fetch(url, { ...init, headers, cache: "no-store" })
  }

  const headerKey = Array.from(headers.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, value]) => `${name}:${value}`)
    .join("\n")
  const key = `${namespaceGeneration}\n${url}\n${headerKey}`
  const current = pendingGets.get(key)
  if (current) return current.then((response) => response.clone())

  const request = fetch(url, { ...init, headers, cache: "no-store" }).finally(
    () => pendingGets.delete(key)
  )
  pendingGets.set(key, request)
  return request.then((response) => response.clone())
}

export async function buddyClientError(response: Response) {
  const contentType = response.headers.get("content-type")
  if (contentType?.toLowerCase().includes("text/html")) {
    return `Upstream gateway error (HTTP ${response.status})`
  }
  const text = (await response.text()).trim()
  if (!text) return response.statusText || "Request failed"
  return parseBuddyErrorText(text, response.status)
}
