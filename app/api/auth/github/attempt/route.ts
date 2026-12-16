import { buddyFetch, getLoginAttempt, saveBuddySession } from "@/lib/auth-flow"
import { safeReturnTo } from "@/lib/github-auth"

const noStore = { "cache-control": "no-store" }

export async function GET() {
  const attempt = await getLoginAttempt()
  const attemptId = attempt.attemptId
  const attemptToken = attempt.attemptToken
  if (
    !attemptId ||
    !attemptToken ||
    !/^attempt_[A-Za-z0-9_-]{16,80}$/.test(attemptId)
  ) {
    return Response.json(
      { status: "expired" },
      { status: 401, headers: noStore }
    )
  }
  const headers = {
    authorization: `Bearer ${attemptToken}`,
    accept: "application/json",
  }
  let response: Response
  try {
    response = await buddyFetch(
      `/api/v1/auth/login-attempts/${encodeURIComponent(attemptId)}`,
      { headers }
    )
  } catch {
    return Response.json(
      { status: "unavailable" },
      { status: 503, headers: noStore }
    )
  }
  if (!response.ok) {
    if (response.status === 401) {
      attempt.destroy()
      await attempt.save()
      return Response.json(
        { status: "expired" },
        { status: 401, headers: noStore }
      )
    }
    return Response.json(
      { status: "unavailable" },
      { status: 503, headers: noStore }
    )
  }
  const result = (await response.json().catch(() => null)) as {
    status?: unknown
  } | null
  if (!result || typeof result.status !== "string") {
    return Response.json(
      { status: "unavailable" },
      { status: 502, headers: noStore }
    )
  }
  if (result.status === "conflict" || result.status === "repair_required") {
    attempt.destroy()
    await attempt.save()
    return Response.json({ status: result.status }, { headers: noStore })
  }
  if (result.status !== "ready") {
    return Response.json({ status: result.status }, { headers: noStore })
  }

  let complete: Response
  try {
    complete = await buddyFetch(
      `/api/v1/auth/login-attempts/${encodeURIComponent(attemptId)}/complete`,
      { method: "POST", headers }
    )
  } catch {
    return Response.json(
      { status: "unavailable" },
      { status: 503, headers: noStore }
    )
  }
  const issued = (await complete.json().catch(() => null)) as Record<
    string,
    unknown
  > | null
  if (
    !complete.ok ||
    issued?.status !== "authenticated" ||
    typeof issued.token !== "string"
  ) {
    if (complete.status === 401 || complete.status === 409 || complete.ok) {
      attempt.destroy()
      await attempt.save()
      return Response.json(
        { status: "failed" },
        { status: complete.ok ? 502 : 409, headers: noStore }
      )
    }
    return Response.json(
      { status: "unavailable" },
      { status: 503, headers: noStore }
    )
  }
  const saved = await saveBuddySession(
    issued.token,
    issued.absoluteExpiresAt,
    issued.expiresAt
  )
  const returnTo = safeReturnTo(attempt.returnTo)
  attempt.destroy()
  await attempt.save()
  return saved
    ? Response.json({ status: "authenticated", returnTo }, { headers: noStore })
    : Response.json({ status: "failed" }, { status: 502, headers: noStore })
}
