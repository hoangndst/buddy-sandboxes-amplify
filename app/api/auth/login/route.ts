import { hasSameOrigin } from "@/lib/github-auth"
import { sessionIssuedSchema, whoamiSchema } from "@/lib/schemas"
import { buddyOrigin, getSession } from "@/lib/session"

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return Response.json({ error: "Invalid request origin" }, { status: 403 })
  }
  if (Number(request.headers.get("content-length") || 0) > 8192) {
    return Response.json({ error: "Request is too large" }, { status: 413 })
  }
  const body = (await request.json().catch(() => null)) as {
    token?: unknown
  } | null
  const token = typeof body?.token === "string" ? body.token.trim() : ""
  if (!token || token.length > 8192) {
    return Response.json(
      { error: "Enter a valid Buddy token" },
      { status: 400 }
    )
  }

  let response: Response
  try {
    response = await fetch(new URL("/api/v1/auth/sessions", buddyOrigin()), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    return Response.json({ error: "Buddy API is unavailable" }, { status: 502 })
  }
  if (!response.ok) {
    return Response.json(
      {
        error:
          response.status === 401
            ? "Token was rejected"
            : response.status === 403
              ? "Use an API token to sign in"
              : "Could not create a browser session",
      },
      {
        status:
          response.status === 401 || response.status === 403
            ? response.status
            : 502,
      }
    )
  }

  const issued = sessionIssuedSchema.safeParse(
    await response.json().catch(() => null)
  )
  if (!issued.success) {
    return Response.json(
      { error: "Buddy API returned an invalid session" },
      { status: 502 }
    )
  }

  const revokeIssuedSession = () =>
    fetch(new URL("/api/v1/auth/sessions/current", buddyOrigin()), {
      method: "DELETE",
      headers: { Authorization: `Bearer ${issued.data.token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    }).catch(() => undefined)

  let identityResponse: Response
  try {
    identityResponse = await fetch(
      new URL("/api/v1/auth/whoami", buddyOrigin()),
      {
        headers: {
          Authorization: `Bearer ${issued.data.token}`,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      }
    )
  } catch {
    await revokeIssuedSession()
    return Response.json({ error: "Buddy API is unavailable" }, { status: 502 })
  }
  if (!identityResponse.ok) {
    await revokeIssuedSession()
    return Response.json(
      { error: "Could not verify the new session" },
      { status: 502 }
    )
  }
  const identity = whoamiSchema.safeParse(
    await identityResponse.json().catch(() => null)
  )
  if (!identity.success) {
    await revokeIssuedSession()
    return Response.json(
      { error: "Buddy API returned an invalid identity" },
      { status: 502 }
    )
  }

  try {
    const session = await getSession()
    session.token = issued.data.token
    session.expiresAt = Date.parse(issued.data.absoluteExpiresAt)
    session.user = identity.data.user
    session.namespace = identity.data.namespace
    session.activeNamespace =
      identity.data.activeNamespace || identity.data.namespace
    session.role = identity.data.role
    await session.save()
    return Response.json({ ok: true })
  } catch {
    await revokeIssuedSession()
    return Response.json(
      { error: "Could not save the browser session" },
      { status: 500 }
    )
  }
}
