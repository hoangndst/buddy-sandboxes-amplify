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
  return text || response.statusText || "Request failed"
}
