"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import {
  adminSandboxListSchema,
  adminSettingsSchema,
} from "@/lib/admin-views"
import { BuddyError, buddy, buddyParsed, readBuddyError } from "@/lib/buddy"

const email = z.string().trim().pipe(z.email("Enter an email address"))
const userId = z.string().trim().min(1)
const namespace = z.string().trim().min(1)
const sandboxName = z.string().trim().min(1)

const settingsInput = z.object({
  defaultMaxOwnedNamespaces: z.number().int().min(0),
  provisioningEnabled: z.boolean(),
  provisioningTenantLimit: z.number().int().min(0),
  provisioningConcurrentLimit: z.number().int().min(0),
})

const createUserInput = z.object({
  email,
  namespace,
  displayName: z.string().trim().max(80).optional(),
})

const roleInput = z.object({
  userId,
  role: z.enum(["user", "admin"]),
})

const disabledInput = z.object({
  userId,
  disabled: z.boolean(),
})

const quotaInput = z.object({
  userId,
  maxOwnedNamespaces: z.number().int().min(0).nullable(),
})

const tokenIssuedSchema = z.object({
  id: z.string(),
  token: z.string(),
})

function revalidateAdmin() {
  revalidatePath("/admin/settings")
  revalidatePath("/admin/users")
  revalidatePath("/admin/resources")
  revalidatePath("/admin/audit-log")
}

async function run(
  fn: () => Promise<void>
): Promise<{ ok: true } | { error: string }> {
  try {
    await fn()
    revalidateAdmin()
    return { ok: true }
  } catch (error) {
    if (error instanceof BuddyError) {
      return { error: readBuddyError(error, "Request failed") }
    }
    if (error instanceof z.ZodError) {
      return { error: error.issues[0]?.message ?? "Check the form" }
    }
    throw error
  }
}

export async function updateAdminSettings(
  raw: z.infer<typeof settingsInput>
): Promise<
  | { ok: true; data: z.infer<typeof adminSettingsSchema> }
  | { error: string }
> {
  try {
    const input = settingsInput.parse(raw)
    const data = await buddyParsed("admin/settings", adminSettingsSchema, {
      method: "PATCH",
      body: JSON.stringify(input),
    })
    revalidateAdmin()
    return { ok: true, data }
  } catch (error) {
    if (error instanceof BuddyError) {
      return { error: readBuddyError(error, "Could not save settings") }
    }
    if (error instanceof z.ZodError) {
      return { error: error.issues[0]?.message ?? "Check the form" }
    }
    throw error
  }
}

export async function createAdminUser(
  raw: z.infer<typeof createUserInput>
): Promise<{ ok: true } | { error: string }> {
  const input = createUserInput.parse(raw)
  return run(() =>
    buddy("admin/users", {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        namespace: input.namespace,
        ...(input.displayName ? { displayName: input.displayName } : {}),
      }),
    }).then(() => undefined)
  )
}

export async function patchAdminUserRole(
  raw: z.infer<typeof roleInput>
): Promise<{ ok: true } | { error: string }> {
  const input = roleInput.parse(raw)
  return run(() =>
    buddy(`admin/users/${encodeURIComponent(input.userId)}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role: input.role }),
    }).then(() => undefined)
  )
}

export async function patchAdminUserDisabled(
  raw: z.infer<typeof disabledInput>
): Promise<{ ok: true } | { error: string }> {
  const input = disabledInput.parse(raw)
  return run(() =>
    buddy(`admin/users/${encodeURIComponent(input.userId)}`, {
      method: "PATCH",
      body: JSON.stringify({ disabled: input.disabled }),
    }).then(() => undefined)
  )
}

export async function patchAdminUserQuota(
  raw: z.infer<typeof quotaInput>
): Promise<{ ok: true } | { error: string }> {
  const input = quotaInput.parse(raw)
  return run(() =>
    buddy(`admin/users/${encodeURIComponent(input.userId)}/quota`, {
      method: "PATCH",
      body: JSON.stringify({
        maxOwnedNamespaces: input.maxOwnedNamespaces,
      }),
    }).then(() => undefined)
  )
}

export async function issueAdminUserToken(
  id: string
): Promise<
  | { ok: true; data: z.infer<typeof tokenIssuedSchema> }
  | { error: string }
> {
  const parsed = userId.parse(id)
  try {
    const data = await buddyParsed(
      `admin/users/${encodeURIComponent(parsed)}/tokens`,
      tokenIssuedSchema,
      { method: "POST", body: JSON.stringify({}) }
    )
    revalidateAdmin()
    return { ok: true, data }
  } catch (error) {
    if (error instanceof BuddyError) {
      return { error: readBuddyError(error, "Could not issue token") }
    }
    if (error instanceof z.ZodError) {
      return { error: error.issues[0]?.message ?? "Check the form" }
    }
    throw error
  }
}

export async function revokeAdminUserToken(input: {
  userId: string
  tokenId: string
}): Promise<{ ok: true } | { error: string }> {
  const parsedUser = userId.parse(input.userId)
  const parsedToken = z.string().trim().min(1).parse(input.tokenId)
  return run(() =>
    buddy(
      `admin/users/${encodeURIComponent(parsedUser)}/tokens/${encodeURIComponent(parsedToken)}`,
      { method: "DELETE" }
    ).then(() => undefined)
  )
}

export async function deleteAdminUserSandbox(input: {
  userId: string
  name: string
}): Promise<{ ok: true } | { error: string }> {
  const parsedUser = userId.parse(input.userId)
  const name = sandboxName.parse(input.name)
  return run(() =>
    buddy(
      `admin/users/${encodeURIComponent(parsedUser)}/sandboxes/${encodeURIComponent(name)}`,
      { method: "DELETE" }
    ).then(() => undefined)
  )
}

export async function listAdminUserSandboxes(
  id: string
): Promise<
  | { ok: true; items: { name: string; phase?: string | null }[] }
  | { error: string }
> {
  try {
    const parsed = userId.parse(id)
    const data = await buddyParsed(
      `admin/users/${encodeURIComponent(parsed)}/sandboxes`,
      adminSandboxListSchema
    )
    return { ok: true, items: data.items ?? [] }
  } catch (error) {
    if (error instanceof BuddyError) {
      return {
        error: readBuddyError(error, "Could not load sandboxes"),
      }
    }
    if (error instanceof z.ZodError) {
      return { error: error.issues[0]?.message ?? "Invalid request" }
    }
    throw error
  }
}