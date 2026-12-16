import "server-only"

import { getIronSession, type SessionOptions } from "iron-session"
import { cookies } from "next/headers"
import { cache } from "react"

export type BuddySession = {
  token?: string
  expiresAt?: number
  user?: string
  namespace?: string
  activeNamespace?: string
  role?: string
}

function options(): SessionOptions {
  const password = process.env.SESSION_PASSWORD
  if (!password || password.length < 32) {
    throw new Error("SESSION_PASSWORD must be at least 32 characters")
  }
  return {
    password,
    cookieName:
      process.env.NODE_ENV === "production"
        ? "__Host-buddy_session"
        : "buddy_session",
    ttl: 60 * 60 * 12,
    cookieOptions: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    },
  }
}

/** One session object per request so layout can clear a stale namespace for child loads. */
export const getSession = cache(async () => {
  return getIronSession<BuddySession>(await cookies(), options())
})

export function sessionIsCurrent(session: BuddySession) {
  return Boolean(
    session.token && session.expiresAt && session.expiresAt > Date.now()
  )
}

export { buddyOrigin } from "@/lib/origin"
