"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { BuddyError, buddy, buddyParsed, readBuddyError } from "@/lib/buddy"
import { namespaceHeader } from "@/lib/namespace"
import { resourceId, sandboxName } from "@/lib/names"
import {
  callerSchema,
  displayNameSchema,
  invitationCreatedSchema,
  invitationEmailSchema,
  invitationRoleSchema,
  memberRoleSchema,
  namespaceMemberSchema,
} from "@/lib/namespace-views"
import { namespaceListSchema } from "@/lib/schemas"
import { getSession } from "@/lib/session"

const displayName = z.string().trim().min(1).max(64)
const idempotencyKey = z.string().trim().min(8).max(128)

const provisioningSchema = z.object({
  operationId: z.string(),
  namespace: z.string(),
  status: z.string(),
  failureCode: z.string().optional(),
  displayName: z.string().optional(),
})

export type Provisioning = z.infer<typeof provisioningSchema>

async function run<T>(
  fn: () => Promise<T>
): Promise<{ data: T } | { error: string }> {
  try {
    return { data: await fn() }
  } catch (error) {
    if (error instanceof BuddyError) {
      return { error: readBuddyError(error, "Request failed") }
    }
    throw error
  }
}

export async function switchNamespace(namespace: string) {
  const parsed = sandboxName.safeParse(namespace)
  if (!parsed.success) return { error: "Invalid namespace" }
  const session = await getSession()
  if (!session.token) return { error: "Sign in required" }
  let identity: z.infer<typeof callerSchema>
  try {
    identity = await buddyParsed("auth/whoami", callerSchema, {
      headers: { "X-Buddy-Namespace": parsed.data },
    })
  } catch (error) {
    return actionError(error)
  }
  if (
    identity.activeNamespace !== parsed.data ||
    !identity.activeNamespaceRole
  ) {
    return { error: "Buddy API did not confirm namespace access" }
  }
  session.user = identity.user
  session.namespace = identity.namespace
  session.activeNamespace = identity.activeNamespace
  if (identity.role) session.role = identity.role
  await session.save()
  revalidatePath("/", "layout")
  return { ok: true as const }
}

export async function startNamespace(name: string, key: string) {
  const parsedName = displayName.safeParse(name)
  const parsedKey = idempotencyKey.safeParse(key)
  if (!parsedName.success || !parsedKey.success) {
    return { error: "Enter a display name" }
  }
  return run(() =>
    buddyParsed("namespaces", provisioningSchema, {
      method: "POST",
      headers: { "idempotency-key": parsedKey.data },
      body: JSON.stringify({ displayName: parsedName.data }),
    })
  )
}

export async function readNamespaceProvisioning(operationId: string) {
  const parsed = z.string().trim().min(1).max(200).safeParse(operationId)
  if (!parsed.success) return { error: "Invalid operation" }
  return run(() =>
    buddyParsed(
      `namespaces/provisioning/${encodeURIComponent(parsed.data)}`,
      provisioningSchema
    )
  )
}

function denied(scope: { error?: string }): scope is { error: string } {
  return typeof scope.error === "string"
}

function actionError(error: unknown): { error: string } {
  if (error instanceof BuddyError) {
    return { error: readBuddyError(error, "Request failed") }
  }
  throw error
}

async function scopedNamespace(formData: FormData) {
  const session = await getSession()
  const current = sandboxName.safeParse(
    namespaceHeader(session.activeNamespace, session.namespace)
  )
  const submitted = sandboxName.safeParse(formData.get("namespace"))
  if (
    !current.success ||
    !submitted.success ||
    submitted.data !== current.data
  ) {
    return { error: "Switch to this namespace before changing it" }
  }
  return { namespace: current.data }
}

async function anotherNamespace(current: string) {
  const listed = await buddyParsed("namespaces", namespaceListSchema)
  for (const item of listed.items ?? []) {
    if (item.name === current) continue
    const parsed = sandboxName.safeParse(item.name)
    if (parsed.success) return parsed.data
  }
  return undefined
}

async function rememberNamespace(left: string, next?: string) {
  const session = await getSession()
  if (next) {
    session.activeNamespace = next
    if (!session.namespace || session.namespace === left) {
      session.namespace = next
    }
  } else {
    if (session.activeNamespace === left) delete session.activeNamespace
    if (session.namespace === left) delete session.namespace
  }
  await session.save()
  try {
    const identity = await buddyParsed("auth/whoami", callerSchema)
    session.user = identity.user
    session.namespace = identity.namespace
    session.activeNamespace = identity.activeNamespace || identity.namespace
    if (identity.role) session.role = identity.role
    await session.save()
  } catch (error) {
    if (!(error instanceof BuddyError)) throw error
  }
}

function refreshConsole() {
  revalidatePath("/", "layout")
}

export async function renameNamespace(
  _state: { error: string } | { saved: true } | null,
  formData: FormData
): Promise<{ error: string } | { saved: true }> {
  const scope = await scopedNamespace(formData)
  if (denied(scope)) return scope
  const name = displayNameSchema.safeParse(formData.get("displayName"))
  if (!name.success) {
    return { error: name.error.issues[0]?.message ?? "Enter a display name" }
  }
  try {
    await buddy(`namespaces/${encodeURIComponent(scope.namespace)}`, {
      method: "PATCH",
      body: JSON.stringify({ displayName: name.data }),
    })
  } catch (error) {
    return actionError(error)
  }
  refreshConsole()
  return { saved: true }
}

export async function createInvitation(
  _state: { error: string } | { token: string; email: string } | null,
  formData: FormData
): Promise<{ error: string } | { token: string; email: string }> {
  const scope = await scopedNamespace(formData)
  if (denied(scope)) return scope
  const email = invitationEmailSchema.safeParse(formData.get("email"))
  if (!email.success) return { error: "Enter an email address" }
  const role = invitationRoleSchema.safeParse(formData.get("role"))
  if (!role.success) return { error: "Choose a role" }
  try {
    const created = await buddyParsed(
      `namespaces/${encodeURIComponent(scope.namespace)}/invitations`,
      invitationCreatedSchema,
      {
        method: "POST",
        body: JSON.stringify({ email: email.data, role: role.data }),
      }
    )
    refreshConsole()
    return { token: created.token, email: created.invitation.invitedEmail }
  } catch (error) {
    return actionError(error)
  }
}

export async function revokeInvitation(
  _state: { error: string } | { saved: true } | null,
  formData: FormData
): Promise<{ error: string } | { saved: true }> {
  const scope = await scopedNamespace(formData)
  if (denied(scope)) return scope
  const invitationId = resourceId.safeParse(formData.get("invitationId"))
  if (!invitationId.success) return { error: "Invalid invitation" }
  try {
    await buddy(
      `namespaces/${encodeURIComponent(scope.namespace)}/invitations/${encodeURIComponent(invitationId.data)}`,
      { method: "DELETE" }
    )
  } catch (error) {
    return actionError(error)
  }
  refreshConsole()
  return { saved: true }
}

export async function updateMemberRole(
  _state: { error: string } | { saved: true } | null,
  formData: FormData
): Promise<{ error: string } | { saved: true }> {
  const scope = await scopedNamespace(formData)
  if (denied(scope)) return scope
  const userId = resourceId.safeParse(formData.get("userId"))
  if (!userId.success) return { error: "Invalid member" }
  const role = memberRoleSchema.safeParse(formData.get("role"))
  if (!role.success) return { error: "Choose a role" }
  try {
    await buddyParsed(
      `namespaces/${encodeURIComponent(scope.namespace)}/members/${encodeURIComponent(userId.data)}`,
      namespaceMemberSchema,
      {
        method: "PATCH",
        body: JSON.stringify({ role: role.data }),
      }
    )
  } catch (error) {
    return actionError(error)
  }
  refreshConsole()
  return { saved: true }
}

export async function removeMember(
  _state: { error: string } | { saved: true } | null,
  formData: FormData
): Promise<{ error: string } | { saved: true }> {
  const scope = await scopedNamespace(formData)
  if (denied(scope)) return scope
  const userId = resourceId.safeParse(formData.get("userId"))
  if (!userId.success) return { error: "Invalid member" }
  try {
    await buddy(
      `namespaces/${encodeURIComponent(scope.namespace)}/members/${encodeURIComponent(userId.data)}`,
      { method: "DELETE" }
    )
  } catch (error) {
    return actionError(error)
  }
  refreshConsole()
  return { saved: true }
}

export async function leaveNamespace(
  _state: { error: string } | { saved: true } | null,
  formData: FormData
): Promise<{ error: string } | { saved: true }> {
  const scope = await scopedNamespace(formData)
  if (denied(scope)) return scope
  let caller: z.infer<typeof callerSchema>
  try {
    caller = await buddyParsed("auth/whoami", callerSchema)
  } catch (error) {
    return actionError(error)
  }
  const userId = resourceId.safeParse(caller.id)
  if (!userId.success) return { error: "Could not resolve the signed-in user" }
  let next: string | undefined
  try {
    next = await anotherNamespace(scope.namespace)
  } catch (error) {
    if (!(error instanceof BuddyError)) throw error
  }
  try {
    await buddy(
      `namespaces/${encodeURIComponent(scope.namespace)}/members/${encodeURIComponent(userId.data)}`,
      { method: "DELETE" }
    )
  } catch (error) {
    return actionError(error)
  }
  await rememberNamespace(scope.namespace, next)
  refreshConsole()
  redirect("/?notice=left")
}

export async function deleteNamespace(
  _state: { error: string } | { saved: true } | null,
  formData: FormData
): Promise<{ error: string } | { saved: true }> {
  const scope = await scopedNamespace(formData)
  if (denied(scope)) return scope
  let next: string | undefined
  try {
    next = await anotherNamespace(scope.namespace)
  } catch (error) {
    if (!(error instanceof BuddyError)) throw error
  }
  try {
    await buddy(`namespaces/${encodeURIComponent(scope.namespace)}`, {
      method: "DELETE",
    })
  } catch (error) {
    return actionError(error)
  }
  await rememberNamespace(scope.namespace, next)
  refreshConsole()
  redirect("/?notice=deleted")
}
