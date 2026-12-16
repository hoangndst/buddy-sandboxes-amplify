import { NextResponse, type NextRequest } from "next/server"

export function proxy(request: NextRequest) {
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
    "/((?!_next/static|_next/image|favicon.ico|login|api/auth|.*\\.(?:svg|png|ico|jpg|jpeg|gif|webp)$).*)",
  ],
}
