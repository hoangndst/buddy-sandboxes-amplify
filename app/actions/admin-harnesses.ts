"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { BuddyError, buddy, readBuddyError } from "@/lib/buddy"

const lineList = z.array(z.string().trim().min(1))

const createInput = z.object({
  name: z.string().trim().min(1).max(120),
  image: z.string().trim().min(1).max(500),
  entrypoint: z.string().trim().max(500).optional(),
  provider: z.enum(["openai", "anthropic", "none"]).optional(),
  requiresWorkspace: z.boolean(),
  enabled: z.boolean(),
  modelAllowlist: lineList.optional(),
  allowedNamespaces: lineList.optional(),
})

const updateInput = z.discriminatedUnion("builtin", [
  z.object({
    id: z.string().trim().min(1),
    builtin: z.literal(true),
    image: z.string().trim().min(1).max(500),
    enabled: z.boolean(),
  }),
  z.object({
    id: z.string().trim().min(1),
    builtin: z.literal(false),
    enabled: z.boolean(),
    requiresWorkspace: z.boolean(),
    modelAllowlist: lineList.optional(),
    allowedNamespaces: lineList.optional(),
  }),
])

async function run(
  fn: () => Promise<void>
): Promise<{ ok: true } | { error: string }> {
  try {
    await fn()
    revalidatePath("/admin/runtimes")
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

export async function createAdminHarness(
  raw: z.infer<typeof createInput>
): Promise<{ ok: true } | { error: string }> {
  const input = createInput.parse(raw)
  const body = {
    name: input.name,
    image: input.image,
    requiresWorkspace: input.requiresWorkspace,
    enabled: input.enabled,
    ...(input.entrypoint ? { entrypoint: input.entrypoint } : {}),
    ...(input.provider && input.provider !== "none"
      ? { provider: input.provider }
      : {}),
    ...(input.modelAllowlist?.length
      ? { modelAllowlist: input.modelAllowlist }
      : {}),
    ...(input.allowedNamespaces?.length
      ? { allowedNamespaces: input.allowedNamespaces }
      : {}),
  }
  return run(() =>
    buddy("admin/harnesses", {
      method: "POST",
      body: JSON.stringify(body),
    }).then(() => undefined)
  )
}

export async function updateAdminHarness(
  raw: z.infer<typeof updateInput>
): Promise<{ ok: true } | { error: string }> {
  const input = updateInput.parse(raw)
  const body =
    input.builtin === true
      ? { image: input.image, enabled: input.enabled }
      : {
          enabled: input.enabled,
          requiresWorkspace: input.requiresWorkspace,
          modelAllowlist: input.modelAllowlist ?? [],
          allowedNamespaces: input.allowedNamespaces ?? [],
        }
  return run(() =>
    buddy(`admin/harnesses/${encodeURIComponent(input.id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }).then(() => undefined)
  )
}

export async function deleteAdminHarness(
  id: string
): Promise<{ ok: true } | { error: string }> {
  const parsed = z.string().trim().min(1).parse(id)
  return run(() =>
    buddy(`admin/harnesses/${encodeURIComponent(parsed)}`, {
      method: "DELETE",
    }).then(() => undefined)
  )
}
