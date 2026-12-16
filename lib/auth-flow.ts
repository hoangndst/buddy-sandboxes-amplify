import "server-only"

import { getIronSession, type SessionOptions } from "iron-session"
import { cookies } from "next/headers"

import { whoamiSchema } from "@/lib/schemas"
import { buddyOrigin, getSession } from "@/lib/session"

type OAuthFlow = {
  state?: string
  verifier?: string
  intent?: "login" | "link"
  returnTo?: string
}

type LoginAttempt = {
  attemptId?: string
  attemptToken?: string
  returnTo?: string
}

function options(cookieName: string): SessionOptions {
  const password = process.env.SESSION_PASSWORD
  if (!password || password.length < 32) {
    throw new Error("SESSION_PASSWORD must be at least 32 characters")
  }
  return {
    password,
    cookieName:
      process.env.NODE_ENV === "production"
        ? `__Host-${cookieName}`
        : cookieName,
    ttl: 10 * 60,
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 10 * 60,
    },
  }
}

export async function getOAuthFlow() {
  return getIronSession<OAuthFlow>(await cookies(), options("buddy_oauth_flow"))
}

export async function getLoginAttempt() {
  return getIronSession<LoginAttempt>(
    await cookies(),
    options("buddy_login_attempt")
  )
}

export async function saveBuddySession(
  token: string,
  absoluteExpiresAt: unknown,
  expiresAt: unknown
) {
  const expiry = Date.parse(
    typeof absoluteExpiresAt === "string"
      ? absoluteExpiresAt
      : typeof expiresAt === "string"
        ? expiresAt
        : ""
  )
  if (!token || token.length > 8192 || !Number.isFinite(expiry)) return false
  let response: Response
  try {
    response = await fetch(new URL("/api/v1/auth/whoami", buddyOrigin()), {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    })
  } catch {
    return false
  }
  if (!response.ok) return false
  const identity = whoamiSchema.safeParse(
    await response.json().catch(() => null)
  )
  if (!identity.success) return false
  const session = await getSession()
  session.token = token
  session.expiresAt = expiry
  session.user = identity.data.user
  session.namespace = identity.data.namespace
  session.activeNamespace =
    identity.data.activeNamespace || identity.data.namespace
  session.role = identity.data.role
  await session.save()
  return true
}

export function buddyFetch(path: string, init: RequestInit = {}) {
  return fetch(new URL(path, buddyOrigin()), {
    ...init,
    cache: "no-store",
    signal: init.signal ?? AbortSignal.timeout(10000),
  })
}
