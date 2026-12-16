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
  const text = (await response.text()).trim()
  if (!text) return response.statusText || "Request failed"
  try {
    const body = JSON.parse(text) as { error?: unknown; message?: unknown }
    if (typeof body.error === "string" && body.error) return body.error
    if (typeof body.message === "string" && body.message) return body.message
  } catch {
    // The API sometimes returns plain text.
  }
  return text
}
