"use server"

import { revalidatePath } from "next/cache"

import { BuddyError, buddyParsed, readBuddyError } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
import { namespaceMembershipSchema, whoamiSchema } from "@/lib/schemas"
import { getSession } from "@/lib/session"

export async function acceptInvitation(token: string) {
  const invitation = token.trim()
  if (!invitation || invitation.length > 512) {
    return { error: "Invitation token is required" }
  }
  try {
    const membership = await buddyParsed(
      "invitations/accept",
      namespaceMembershipSchema,
      {
        method: "POST",
        body: JSON.stringify({ token: invitation }),
      }
    )
    const switched = await confirmNamespace(membership.namespace)
    revalidatePath("/", "layout")
    return { namespace: membership.namespace, switched }
  } catch (error) {
    if (error instanceof BuddyError) {
      return { error: readBuddyError(error, "Could not accept invitation") }
    }
    throw error
  }
}

async function confirmNamespace(namespace: string) {
  const parsed = sandboxName.safeParse(namespace)
  if (!parsed.success) return false
  try {
    const identity = await buddyParsed("auth/whoami", whoamiSchema, {
      headers: { "X-Buddy-Namespace": parsed.data },
    })
    if (
      identity.activeNamespace !== parsed.data ||
      !identity.activeNamespaceRole
    ) {
      return false
    }
    const session = await getSession()
    session.user = identity.user
    session.namespace = identity.namespace
    session.activeNamespace = identity.activeNamespace || identity.namespace
    if (identity.role) session.role = identity.role
    await session.save()
    return true
  } catch (error) {
    if (error instanceof BuddyError) return false
    throw error
  }
}
