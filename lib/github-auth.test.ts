import { describe, expect, test } from "bun:test"

import {
  isGitHubAuthorizeUrl,
  isPublicAppPath,
  requestOrigin,
  safeReturnTo,
  sameSecret,
} from "./github-auth"

describe("github auth", () => {
  test("keeps sign-in routes public and console routes private", () => {
    expect(isPublicAppPath("/login")).toBe(true)
    expect(isPublicAppPath("/api/auth/github/start")).toBe(true)
    expect(isPublicAppPath("/auth/github/callback")).toBe(true)
    expect(isPublicAppPath("/auth/provisioning")).toBe(true)
    expect(isPublicAppPath("/invitations")).toBe(true)
    expect(isPublicAppPath("/invitations/accept")).toBe(true)
    expect(isPublicAppPath("/sandboxes")).toBe(false)
    expect(isPublicAppPath("/auth/device")).toBe(false)
    expect(isPublicAppPath("/auth/github-other")).toBe(false)
  })

  test("accepts only a same-site return path", () => {
    expect(safeReturnTo("/sandboxes")).toBe("/sandboxes")
    expect(safeReturnTo("https://evil.example/sandboxes")).toBe("/")
    expect(safeReturnTo("//evil.example")).toBe("/")
  })

  test("compares secrets in constant time and rejects a length mismatch", () => {
    expect(sameSecret("abc", "abc")).toBe(true)
    expect(sameSecret("abc", "abd")).toBe(false)
    expect(sameSecret("abc", "abcd")).toBe(false)
  })

  test("accepts only the GitHub authorize URL", () => {
    expect(
      isGitHubAuthorizeUrl(
        "https://github.com/login/oauth/authorize?client_id=1"
      )
    ).toBe(true)
    expect(
      isGitHubAuthorizeUrl("https://evil.example/login/oauth/authorize")
    ).toBe(false)
    expect(isGitHubAuthorizeUrl("https://github.com/other")).toBe(false)
  })

  test("prefers the request Origin and falls back to the UI origin", () => {
    const request = (headers: Record<string, string>) =>
      new Request("http://internal:3000/api/buddy", {
        method: "POST",
        headers,
      })
    expect(
      requestOrigin(
        request({
          origin: "https://preview.example.com",
          host: "preview.example.com",
        })
      )
    ).toBe("https://preview.example.com")
    expect(
      requestOrigin(
        request({ host: "ui.example.com", "x-forwarded-proto": "https" })
      )
    ).toBe("https://ui.example.com")
    expect(
      requestOrigin(request({ origin: "null", host: "localhost:3000" }))
    ).toBe("http://localhost:3000")
    expect(requestOrigin(request({}))).toBe("http://internal:3000")
  })
})
