"use server"

import { redirect } from "next/navigation"

import { safeReturnTo } from "@/lib/github-auth"
import { apiToken } from "@/lib/names"
import { sessionIssuedSchema, whoamiSchema } from "@/lib/schemas"
import { buddyOrigin, getSession } from "@/lib/session"

export async function signIn(
  _state: { error: string } | null,
  formData: FormData
) {
  const parsed = apiToken.safeParse(formData.get("token"))
  if (!parsed.success)
    return { error: parsed.error.issues[0]?.message ?? "Enter an API token" }
  let response: Response
  try {
    response = await fetch(new URL("/api/v1/auth/sessions", buddyOrigin()), {
      method: "POST",
      headers: {
        Authorization: `Bearer ${parsed.data}`,
        Accept: "application/json",
      },
      cache: "no-store",
    })
  } catch {
    return { error: "Buddy API is unavailable" }
  }
  if (!response.ok) {
    return {
      error:
        response.status === 401
          ? "Token was rejected"
          : response.status === 403
            ? "Use an API token to sign in"
            : "Could not create a browser session",
    }
  }
  const issued = sessionIssuedSchema.safeParse(
    await response.json().catch(() => null)
  )
  if (!issued.success) return { error: "Buddy API returned an invalid session" }
  const identityResponse = await fetch(
    new URL("/api/v1/auth/whoami", buddyOrigin()),
    {
      headers: {
        Authorization: `Bearer ${issued.data.token}`,
        Accept: "application/json",
      },
      cache: "no-store",
    }
  ).catch(() => null)
  if (!identityResponse?.ok) {
    await fetch(new URL("/api/v1/auth/sessions/current", buddyOrigin()), {
      method: "DELETE",
      headers: { Authorization: `Bearer ${issued.data.token}` },
      cache: "no-store",
    }).catch(() => undefined)
    return { error: "Could not verify the new session" }
  }
  const identity = whoamiSchema.safeParse(
    await identityResponse.json().catch(() => null)
  )
  if (!identity.success)
    return { error: "Buddy API returned an invalid identity" }
  const session = await getSession()
  session.token = issued.data.token
  session.expiresAt = Date.parse(issued.data.absoluteExpiresAt)
  session.user = identity.data.user
  session.namespace = identity.data.namespace
  session.activeNamespace =
    identity.data.activeNamespace || identity.data.namespace
  session.role = identity.data.role
  await session.save()
  redirect(safeReturnTo(formData.get("next")))
}

export async function signOut() {
  const session = await getSession()
  if (session.token) {
    await fetch(new URL("/api/v1/auth/sessions/current", buddyOrigin()), {
      method: "DELETE",
      headers: { Authorization: `Bearer ${session.token}` },
      cache: "no-store",
    }).catch(() => undefined)
  }
  session.destroy()
  await session.save()
  redirect("/login")
}
