import { describe, expect, test } from "bun:test"

import {
  isGitHubAuthorizeUrl,
  isPublicAppPath,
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
    expect(isPublicAppPath("/explore")).toBe(true)
    expect(isPublicAppPath("/arena/demo")).toBe(true)
    expect(isPublicAppPath("/evidence")).toBe(true)
    expect(isPublicAppPath("/security")).toBe(true)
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
})
