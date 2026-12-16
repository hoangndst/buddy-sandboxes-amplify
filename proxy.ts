import { NextResponse, type NextRequest } from "next/server"

import { isPublicAssetPath } from "./lib/public-path"

export function proxy(request: NextRequest) {
  if (isPublicAssetPath(request.nextUrl.pathname)) {
    return NextResponse.next()
  }
  const hasSession =
    request.cookies.has("buddy_session") ||
    request.cookies.has("__Host-buddy_session")
  if (!hasSession) {
    const login = new URL("/login", request.url)
    login.searchParams.set("next", request.nextUrl.pathname)
    return NextResponse.redirect(login)
  }
  return NextResponse.next()
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|login|api/auth|assets/).*)",
  ],
}
