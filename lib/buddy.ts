import "server-only"

import { redirect } from "next/navigation"
import type { z } from "zod"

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
  const text = error.message.trim()
  if (!text) return fallback
  try {
    const parsed = JSON.parse(text) as {
      error?: unknown
      message?: unknown
      detail?: unknown
    }
    if (!parsed || typeof parsed !== "object") return text
    for (const value of [parsed.error, parsed.message, parsed.detail]) {
      if (typeof value === "string" && value.trim()) return value.trim()
    }
  } catch {
    // The API sometimes returns plain text.
  }
  return text
}

export async function buddy(
  path: string,
  init?: RequestInit
): Promise<unknown> {
  const session = await getSession()
  if (!session.token) {
    redirect("/login")
  }
  const headers = new Headers(init?.headers)
  const namespace = namespaceHeader(session.activeNamespace, session.namespace)
  if (namespace && !headers.has("X-Buddy-Namespace")) {
    headers.set("X-Buddy-Namespace", namespace)
  }
  headers.set("Authorization", `Bearer ${session.token}`)
  headers.set("Accept", "application/json, text/plain")
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json")
  }
  let response: Response
  try {
    response = await fetch(
      new URL(`/api/v1/${path.replace(/^\//, "")}`, buddyOrigin()),
      {
        ...init,
        headers,
        cache: "no-store",
      }
    )
  } catch {
    throw new BuddyError("Buddy API is unavailable", 502)
  }
  if (response.status === 401) {
    session.destroy()
    await session.save()
    redirect("/login")
  }
  if (!response.ok) {
    const text = (await response.text()).trim()
    throw new BuddyError(text || response.statusText, response.status)
  }
  if (response.status === 204) return null
  const type = response.headers.get("content-type") ?? ""
  if (type.includes("json")) return response.json()
  return response.text()
}

export async function buddyParsed<T>(
  path: string,
  schema: z.ZodType<T>,
  init?: RequestInit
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
      return { error: error.message, status: error.status }
    }
    throw error
  }
}
