import { NextResponse, type NextRequest } from "next/server"

import { hasSameOrigin, requestOrigin } from "@/lib/github-auth"
import { namespaceHeader } from "@/lib/namespace"
import { resourceId, sandboxName } from "@/lib/names"
import { buddyOrigin, getSession } from "@/lib/session"

async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const session = await getSession()
  if (!session.token) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 })
  }
  if (
    request.method !== "GET" &&
    request.method !== "HEAD" &&
    !hasSameOrigin(request)
  ) {
    return NextResponse.json(
      { error: "Invalid request origin" },
      { status: 403 }
    )
  }
  const { path } = await context.params
  if (
    !path.length ||
    path.some(
      (part) =>
        !part ||
        part === "." ||
        part === ".." ||
        part.includes("/") ||
        part.includes("\\")
    )
  ) {
    return NextResponse.json({ error: "Invalid API path" }, { status: 400 })
  }
  if (path.length === 1 && path[0] === "ws-tickets") {
    return issueSessionStreamTicket(
      request,
      session.token,
      namespaceHeader(session.activeNamespace, session.namespace)
    )
  }
  const target = new URL(
    `/api/v1/${path.map(encodeURIComponent).join("/")}`,
    buddyOrigin()
  )
  target.search = request.nextUrl.search
  const headers = new Headers()
  for (const name of [
    "accept",
    "content-type",
    "content-disposition",
    "range",
    "idempotency-key",
    "last-event-id",
  ]) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }
  headers.set("Authorization", `Bearer ${session.token}`)
  if (
    request.method === "POST" &&
    path.length === 4 &&
    path[0] === "connectors" &&
    path[2] === "oauth" &&
    path[3] === "start"
  ) {
    headers.set("origin", requestOrigin(request))
  }
  if (!headers.has("Accept")) headers.set("Accept", "*/*")
  const namespace = namespaceHeader(session.activeNamespace, session.namespace)
  if (namespace) headers.set("X-Buddy-Namespace", namespace)
  const hasBody = request.method !== "GET" && request.method !== "HEAD"
  let response: Response
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
      redirect: "manual",
      signal: request.signal,
    })
  } catch {
    return NextResponse.json(
      { error: "Buddy API is unavailable" },
      { status: 502 }
    )
  }
  const outgoing = new Headers()
  for (const name of [
    "content-type",
    "content-disposition",
    "content-length",
    "cache-control",
    "accept-ranges",
    "retry-after",
  ]) {
    const value = response.headers.get(name)
    if (value) outgoing.set(name, value)
  }
  outgoing.set("cache-control", "no-store")
  const contentType = response.headers.get("content-type")?.toLowerCase() ?? ""
  if (!response.ok && contentType.includes("text/html")) {
    return NextResponse.json(
      { error: `Upstream gateway error (HTTP ${response.status})` },
      { status: response.status, headers: { "cache-control": "no-store" } }
    )
  }
  return new NextResponse(response.body, {
    status: response.status,
    headers: outgoing,
  })
}

const sessionStreamTarget =
  /^([^/]+)\/([^|]+)\|lease=([01])\|mode=(ro|rw)\|follow=([01])$/

function sessionStreamTicket(body: unknown) {
  if (!body || typeof body !== "object") return null
  const record = body as { purpose?: unknown; targetId?: unknown }
  if (
    record.purpose !== "session-stream" ||
    typeof record.targetId !== "string"
  ) {
    return null
  }
  const match = sessionStreamTarget.exec(record.targetId)
  if (!match) return null
  const name = sandboxName.safeParse(match[1])
  const id = resourceId.safeParse(match[2])
  if (!name.success || !id.success) return null
  return {
    purpose: "session-stream" as const,
    targetId: `${name.data}/${id.data}|lease=${match[3]}|mode=${match[4]}|follow=${match[5]}`,
  }
}

async function issueSessionStreamTicket(
  request: NextRequest,
  token: string,
  namespace: string
) {
  if (request.method !== "POST") {
    return NextResponse.json(
      { error: "Unknown sandbox request" },
      { status: 404 }
    )
  }
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: "Invalid ticket request" },
      { status: 400 }
    )
  }
  const ticket = sessionStreamTicket(body)
  if (!ticket) {
    return NextResponse.json(
      { error: "Invalid ticket request" },
      { status: 400 }
    )
  }
  const headers = new Headers()
  headers.set("Authorization", `Bearer ${token}`)
  headers.set("Accept", "application/json, text/plain")
  headers.set("Content-Type", "application/json")
  if (namespace) headers.set("X-Buddy-Namespace", namespace)
  let response: Response
  try {
    response = await fetch(new URL("/api/v1/ws-tickets", buddyOrigin()), {
      method: "POST",
      headers,
      body: JSON.stringify(ticket),
      cache: "no-store",
    })
  } catch {
    return NextResponse.json(
      { error: "Buddy API is unavailable" },
      { status: 502 }
    )
  }
  const outgoing = new Headers()
  const contentType = response.headers.get("content-type")
  if (contentType) outgoing.set("content-type", contentType)
  return new NextResponse(response.body, {
    status: response.status,
    headers: outgoing,
  })
}

export const GET = proxy
export const POST = proxy
export const PUT = proxy
export const PATCH = proxy
export const DELETE = proxy
