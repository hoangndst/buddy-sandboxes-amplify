import { NextResponse } from "next/server"

import {
  buddyFetch,
  getLoginAttempt,
  getOAuthFlow,
  saveBuddySession,
} from "@/lib/auth-flow"
import { safeReturnTo, sameSecret } from "@/lib/github-auth"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const state = url.searchParams.get("state") ?? ""
  const code = url.searchParams.get("handoff_code") ?? ""
  const error = url.searchParams.get("error") ?? ""
  const flow = await getOAuthFlow()
  const expectedState = flow.state ?? ""
  const verifier = flow.verifier ?? ""
  const intent = flow.intent ?? "login"
  const returnTo = safeReturnTo(flow.returnTo)
  flow.destroy()
  await flow.save()

  const redirect = (path: string) =>
    NextResponse.redirect(new URL(path, url.origin), {
      headers: {
        "cache-control": "no-store",
        "referrer-policy": "no-referrer",
      },
    })
  const fail = (key: string) =>
    redirect(
      intent === "link"
        ? `/tokens?githubError=${key}`
        : `/login?githubError=${key}`
    )

  if (!sameSecret(state, expectedState) || !verifier) {
    return fail("authorization_failed")
  }
  if (error || !code || code.length > 4096) {
    return fail(
      error === "capacity_exhausted"
        ? "capacity_exhausted"
        : "authorization_failed"
    )
  }

  let response: Response
  try {
    response = await buddyFetch("/api/v1/auth/handoffs/exchange", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({ code, verifier }),
    })
  } catch {
    return fail("exchange_failed")
  }
  const result = (await response.json().catch(() => null)) as Record<
    string,
    unknown
  > | null
  if (!response.ok || !result || typeof result.status !== "string") {
    return fail("exchange_failed")
  }
  if (result.status === "linked" && intent === "link") {
    return redirect("/tokens?githubLinked=1")
  }
  if (result.status === "authenticated" && typeof result.token === "string") {
    const saved = await saveBuddySession(
      result.token,
      result.absoluteExpiresAt,
      result.expiresAt
    )
    return saved ? redirect(returnTo) : fail("session_failed")
  }
  if (
    result.status === "provisioning" &&
    typeof result.attemptId === "string" &&
    typeof result.attemptToken === "string"
  ) {
    const attempt = await getLoginAttempt()
    attempt.attemptId = result.attemptId
    attempt.attemptToken = result.attemptToken
    attempt.returnTo = returnTo
    await attempt.save()
    return redirect("/auth/provisioning")
  }
  return fail("exchange_failed")
}
