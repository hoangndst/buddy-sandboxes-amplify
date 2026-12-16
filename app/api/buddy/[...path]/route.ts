import { NextResponse, type NextRequest } from "next/server"

import { namespaceHeader } from "@/lib/namespace"
import { resourceId, sandboxName } from "@/lib/names"
import { buddyOrigin, getSession } from "@/lib/session"

const reads = new Set([
  "",
  "files",
  "files/content",
  "download",
  "sessions",
  "logs",
  "diagnostics",
])

const posts = new Set([
  "files/mkdir",
  "upload",
  "sessions",
  "suspend",
  "resume",
])

async function proxy(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  const session = await getSession()
  if (!session.token) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 })
  }
  const { path } = await context.params
  if (path.length === 1 && path[0] === "ws-tickets") {
    return issueSessionStreamTicket(
      request,
      session.token,
      namespaceHeader(session.activeNamespace, session.namespace)
    )
  }
  const targetPath = buddyProxyPath(path, request.method)
  if (!targetPath) {
    return NextResponse.json(
      { error: "Unknown buddy request" },
      { status: 404 }
    )
  }
  const target = new URL(`/api/v1/${targetPath}`, buddyOrigin())
  target.search = request.nextUrl.search
  const headers = new Headers()
  headers.set("Authorization", `Bearer ${session.token}`)
  headers.set("Accept", request.headers.get("accept") || "*/*")
  const namespace = namespaceHeader(session.activeNamespace, session.namespace)
  if (namespace) headers.set("X-Buddy-Namespace", namespace)
  const contentType = request.headers.get("content-type")
  if (contentType) headers.set("Content-Type", contentType)
  const hasBody = request.method !== "GET" && request.method !== "HEAD"
  let response: Response
  try {
    response = await fetch(target, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      cache: "no-store",
    })
  } catch {
    return NextResponse.json(
      { error: "Buddy API is unavailable" },
      { status: 502 }
    )
  }
  const outgoing = new Headers()
  for (const name of ["content-type", "content-disposition"]) {
    const value = response.headers.get(name)
    if (value) outgoing.set(name, value)
  }
  return new NextResponse(response.body, {
    status: response.status,
    headers: outgoing,
  })
}

function buddyProxyPath(path: string[], method: string) {
  if (path[0] === "executions") return executionProxyPath(path, method)
  if (path[0] !== "sandboxes" || path.length < 2) return null
  const name = sandboxName.safeParse(decodeURIComponent(path[1] ?? ""))
  if (!name.success) return null
  const rest = path.slice(2).join("/")
  const encoded = `sandboxes/${encodeURIComponent(name.data)}`
  if (method === "GET" && (reads.has(rest) || sessionRead(rest))) {
    return `${encoded}${rest ? `/${rest}` : ""}`
  }
  if (method === "POST" && (posts.has(rest) || rest === "sessions")) {
    return `${encoded}/${rest}`
  }
  if (method === "PUT" && rest === "files/content") return `${encoded}/${rest}`
  if (method === "DELETE" && (rest === "" || sessionId(rest))) {
    return `${encoded}${rest ? `/${rest}` : ""}`
  }
  return null
}

function executionProxyPath(path: string[], method: string) {
  if (method !== "GET" || path.length !== 3 || path[2] !== "logs") return null
  const id = resourceId.safeParse(decodeURIComponent(path[1] ?? ""))
  if (!id.success) return null
  return `executions/${encodeURIComponent(id.data)}/logs`
}

function sessionRead(rest: string) {
  return /^sessions\/[^/]+$/.test(rest) && sessionId(rest)
}

function sessionId(rest: string) {
  const id = rest.match(/^sessions\/([^/]+)$/)?.[1]
  return Boolean(id && resourceId.safeParse(id).success)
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
export const DELETE = proxy
