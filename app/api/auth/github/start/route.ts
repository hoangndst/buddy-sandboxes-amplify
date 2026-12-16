import { createHash, randomBytes } from "node:crypto"

import { buddyFetch, getOAuthFlow } from "@/lib/auth-flow"
import {
  hasSameOrigin,
  isGitHubAuthorizeUrl,
  safeReturnTo,
} from "@/lib/github-auth"
import { getSession } from "@/lib/session"

export async function POST(request: Request) {
  if (!hasSameOrigin(request)) {
    return Response.json({ error: "Invalid request origin" }, { status: 403 })
  }
  if (Number(request.headers.get("content-length") || 0) > 2048) {
    return Response.json({ error: "Request is too large" }, { status: 413 })
  }
  const body = (await request.json().catch(() => null)) as {
    intent?: unknown
    returnTo?: unknown
  } | null
  const intent =
    body?.intent === "link" ? "link" : body?.intent === "login" ? "login" : null
  if (!intent) {
    return Response.json(
      { error: "Invalid GitHub sign-in request" },
      { status: 400 }
    )
  }
  if (intent === "link") {
    const session = await getSession()
    if (
      !session.token ||
      !session.expiresAt ||
      session.expiresAt < Date.now()
    ) {
      return Response.json({ error: "Sign in to link GitHub" }, { status: 401 })
    }
  }

  const flow = await getOAuthFlow()
  const state = randomBytes(32).toString("base64url")
  const verifier = randomBytes(32).toString("base64url")
  flow.state = state
  flow.verifier = verifier
  flow.intent = intent
  flow.returnTo = safeReturnTo(body?.returnTo)
  await flow.save()

  const session = intent === "link" ? await getSession() : null
  let response: Response
  try {
    response = await buddyFetch("/api/v1/auth/github/transactions", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        ...(session?.token ? { authorization: `Bearer ${session.token}` } : {}),
      },
      body: JSON.stringify({
        intent,
        state,
        handoffChallenge: createHash("sha256")
          .update(verifier)
          .digest("base64url"),
        uiCallback: `${new URL(request.url).origin}/auth/github/callback`,
      }),
    })
  } catch {
    flow.destroy()
    await flow.save()
    return Response.json({ error: "Buddy API is unavailable" }, { status: 502 })
  }
  const result = (await response.json().catch(() => null)) as {
    authorizationUrl?: unknown
  } | null
  if (!response.ok || typeof result?.authorizationUrl !== "string") {
    flow.destroy()
    await flow.save()
    const status =
      response.status === 429
        ? 429
        : response.status >= 400 && response.status < 500
          ? response.status
          : 502
    return Response.json(
      {
        error:
          response.status === 429
            ? "Too many GitHub sign-in attempts. Try again shortly."
            : "Could not start GitHub sign-in",
      },
      { status }
    )
  }
  if (!isGitHubAuthorizeUrl(result.authorizationUrl)) {
    flow.destroy()
    await flow.save()
    return Response.json(
      { error: "Buddy API returned an invalid authorization URL" },
      { status: 502 }
    )
  }
  return Response.json(
    { authorizationUrl: result.authorizationUrl },
    { headers: { "cache-control": "no-store" } }
  )
}
