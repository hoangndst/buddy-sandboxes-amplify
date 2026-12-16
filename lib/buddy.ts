import "server-only"

import { redirect } from "next/navigation"
import type { z } from "zod"

import { parseBuddyErrorText } from "@/lib/buddy-error-text"
import { namespaceHeader } from "@/lib/namespace"
import { buddyOrigin, getSession } from "@/lib/session"

export class BuddyError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message)
  }
}

export function readBuddyError(error: BuddyError, fallback: string) {
  const text = parseBuddyErrorText(error.message, error.status).trim()
  return text || fallback
}

export type BuddyInit = RequestInit & {
  /** Pass `null` to omit `X-Buddy-Namespace` (stale-namespace recovery). */
  namespace?: string | null
}

export async function buddy(path: string, init?: BuddyInit): Promise<unknown> {
  const session = await getSession()
  if (!session.token) {
    redirect("/login")
  }
  const { namespace: namespaceOverride, ...requestInit } = init ?? {}
  const headers = new Headers(requestInit.headers)
  if (namespaceOverride === null) {
    headers.delete("X-Buddy-Namespace")
  } else {
    const namespace =
      namespaceOverride ??
      namespaceHeader(session.activeNamespace, session.namespace)
    if (namespace && !headers.has("X-Buddy-Namespace")) {
      headers.set("X-Buddy-Namespace", namespace)
    }
  }
  headers.set("Authorization", `Bearer ${session.token}`)
  headers.set("Accept", "application/json, text/plain")
  if (requestInit.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  let response: Response
  try {
    response = await fetch(
      new URL(`/api/v1/${path.replace(/^\//, "")}`, buddyOrigin()),
      {
        ...requestInit,
        headers,
        cache: "no-store",
      }
    )
  } catch {
    throw new BuddyError("Buddy API is unavailable", 502)
  }
  if (response.status === 401) {
    // Cookie writes are illegal during RSC render; login/logout clear the session.
    redirect("/login")
  }
  if (!response.ok) {
    const text = (await response.text()).trim()
    throw new BuddyError(
      parseBuddyErrorText(text || response.statusText, response.status),
      response.status
    )
  }
  if (response.status === 204) return null
  const type = response.headers.get("content-type") ?? ""
  if (type.includes("json")) return response.json()
  return response.text()
}

export async function buddyParsed<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: BuddyInit
) {
  const data = await buddy(path, init)
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    throw new BuddyError("Buddy API returned an unexpected payload", 502)
  }
  return parsed.data
}

export async function load<T>(
  fn: () => Promise<T>
): Promise<{ data: T } | { error: string; status: number }> {
  try {
    return { data: await fn() }
  } catch (error) {
    if (error instanceof BuddyError) {
      return {
        error: readBuddyError(error, "Request failed"),
        status: error.status,
      }
    }
    throw error
  }
}
