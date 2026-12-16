"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { BuddyError, buddyParsed } from "@/lib/buddy"
import { sandboxName } from "@/lib/names"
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
    if (error instanceof BuddyError) return { error: error.message }
    throw error
  }
}

export async function switchNamespace(namespace: string) {
  const parsed = sandboxName.safeParse(namespace)
  if (!parsed.success) return { error: "Invalid namespace" }
  const session = await getSession()
  if (!session.token) return { error: "Sign in required" }
  session.activeNamespace = parsed.data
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
