import { buddyClient, buddyClientError } from "@/lib/buddy-client"

export async function loadClientJson<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const response = await buddyClient(path, { cache: "no-store", ...init })
  if (!response.ok) throw new Error(await buddyClientError(response))
  return (await response.json()) as T
}
