import { parseBuddyErrorText } from "@/lib/buddy-error-text"

export async function buddyClient(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers)
  if (
    init?.body &&
    !headers.has("Content-Type") &&
    !(init.body instanceof Blob)
  ) {
    headers.set("Content-Type", "application/json")
  }
  return fetch(`/api/buddy/${path.replace(/^\//, "")}`, {
    ...init,
    headers,
    cache: "no-store",
  })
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
