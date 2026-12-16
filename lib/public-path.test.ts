import { describe, expect, test } from "bun:test"
import { NextRequest } from "next/server"

import { config, proxy } from "../proxy"

import { isPublicAssetPath } from "./public-path"

function proxyMatches(pathname: string) {
  const pattern = config.matcher[0]
  if (!pattern) throw new Error("proxy matcher is missing")
  return new RegExp(`^${pattern}$`).test(pathname)
}

describe("public asset namespace", () => {
  test("treats /assets files as public and leaves other paths protected", () => {
    expect(isPublicAssetPath("/assets/buddy.svg")).toBe(true)
    expect(isPublicAssetPath("/assets/buddy-favicon-32.png")).toBe(true)
    expect(isPublicAssetPath("/assets/../sandboxes")).toBe(false)
    expect(isPublicAssetPath("/buddy.svg")).toBe(false)
    expect(isPublicAssetPath("/sandboxes")).toBe(false)
    expect(isPublicAssetPath("/assets-private")).toBe(false)
  })

  test("keeps the proxy matcher on the namespace, not file extensions", () => {
    expect(config.matcher.join(" ")).not.toMatch(/svg|png|jpe?g|webp|gif/)
    expect(proxyMatches("/assets/buddy.svg")).toBe(false)
    expect(proxyMatches("/assets/evidence.json")).toBe(false)
    expect(proxyMatches("/assets/buddy-favicon-32.png")).toBe(false)
    expect(proxyMatches("/buddy.svg")).toBe(true)
    expect(proxyMatches("/sandboxes")).toBe(true)
    expect(proxyMatches("/login")).toBe(false)
    expect(proxyMatches("/api/auth/github/start")).toBe(false)
    expect(proxyMatches("/auth/github/callback")).toBe(false)
    expect(proxyMatches("/auth/provisioning")).toBe(false)
  })

  test("serves an asset without a session and redirects a protected page", () => {
    const asset = proxy(new NextRequest("http://localhost/assets/buddy.svg"))
    expect(asset.status).toBe(200)
    expect(asset.headers.get("location")).toBeNull()

    const callback = proxy(
      new NextRequest("http://localhost/auth/github/callback")
    )
    expect(callback.status).toBe(200)
    expect(callback.headers.get("location")).toBeNull()

    const page = proxy(new NextRequest("http://localhost/sandboxes"))
    expect(page.status).toBe(307)
    expect(page.headers.get("location")).toBe(
      "http://localhost/login?next=%2Fsandboxes"
    )

    const extension = proxy(new NextRequest("http://localhost/buddy.svg"))
    expect(extension.status).toBe(307)
    expect(extension.headers.get("location")).toContain("/login")
  })

  test("serves invitation accept without a session", () => {
    const page = proxy(
      new NextRequest("http://localhost/invitations/accept?token=invite")
    )
    expect(page.status).toBe(200)
    expect(page.headers.get("location")).toBeNull()
  })

  test("serves marketplace pages publicly without widening protected paths", () => {
    const page = proxy(new NextRequest("http://localhost/marketplace"))
    const detail = proxy(
      new NextRequest(
        "http://localhost/marketplace/architecture-review/install"
      )
    )
    const adjacent = proxy(
      new NextRequest("http://localhost/marketplace-admin")
    )

    expect(page.status).toBe(200)
    expect(detail.status).toBe(200)
    expect(adjacent.status).toBe(307)
    expect(adjacent.headers.get("location")).toContain("/login")
  })

  test("sends a signed-out device approval back to login with the code", () => {
    const page = proxy(
      new NextRequest("http://localhost/auth/device?user_code=ABCD2345EFGH")
    )
    expect(page.status).toBe(307)
    expect(page.headers.get("location")).toBe(
      "http://localhost/login?next=%2Fauth%2Fdevice%3Fuser_code%3DABCD2345EFGH"
    )
  })

  test("lets a session cookie through to a protected page", () => {
    const request = new NextRequest("http://localhost/sandboxes", {
      headers: { cookie: "__Host-buddy_session=present" },
    })
    const response = proxy(request)
    expect(response.status).toBe(200)
    expect(response.headers.get("location")).toBeNull()
  })
})
