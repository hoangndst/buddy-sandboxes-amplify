import { timingSafeEqual } from "node:crypto"

const PUBLIC_APP_PREFIXES = [
  "/login",
  "/api/auth",
  "/auth/github",
  "/auth/provisioning",
  "/invitations",
]

export function isPublicAppPath(pathname: string) {
  if (
    /^\/marketplace(?:\/(?!manage(?:\/|$))[a-z0-9-]+(?:\/install)?)?\/?$/.test(
      pathname
    )
  )
    return true
  return PUBLIC_APP_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  )
}

export function safeReturnTo(value: unknown, fallback = "/") {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    return fallback
  }
  try {
    const parsed = new URL(value, "https://buddy.invalid")
    if (parsed.origin !== "https://buddy.invalid") return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}

export function sameSecret(left: string, right: string) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b)
}

export function hasSameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  const host = request.headers.get("host")
  if (!origin || !host) return false
  const forwarded = request.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim()
  const protocol = forwarded || new URL(request.url).protocol.replace(":", "")
  try {
    return new URL(origin).origin === `${protocol}://${host}`
  } catch {
    return false
  }
}

export function isGitHubAuthorizeUrl(value: string) {
  try {
    const url = new URL(value)
    return (
      url.origin === "https://github.com" &&
      url.pathname === "/login/oauth/authorize"
    )
  } catch {
    return false
  }
}
