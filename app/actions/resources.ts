"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { canEditAgent, editorAccess } from "@/lib/agent-access"
import { buddy, buddyParsed, BuddyError } from "@/lib/buddy"
import { resourceId, sandboxName } from "@/lib/names"
import { canSuspendSandbox } from "@/lib/sandbox"
import { agentSchema, sandboxSchema, threadSchema } from "@/lib/schemas"

function failure(error: unknown): { error: string } {
  if (error instanceof BuddyError) return { error: error.message }
  if (error instanceof z.ZodError)
    return { error: error.issues[0]?.message ?? "Check the form" }
  throw error
}

async function mutate(path: string, method: string, body?: unknown) {
  await buddy(path, {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

export async function createSandbox(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const name = sandboxName.parse(formData.get("name"))
    const image = z.string().trim().min(1).max(300).parse(formData.get("image"))
    const provider = z
      .enum(["openai", "anthropic", "none"])
      .parse(formData.get("provider") || "none")
    const credentialId =
      provider === "none" ? undefined : optionalId(formData.get("credentialId"))
    if (provider !== "none" && !credentialId) {
      return {
        error: "Choose a provider credential, or set the provider to none.",
      }
    }
    const gitRaw = String(formData.get("gitUrl") ?? "").trim()
    const gitUrl = gitRaw ? z.string().url().parse(gitRaw) : undefined
    const revision = String(formData.get("revision") ?? "").trim() || undefined
    const maxDurationSeconds = z.coerce
      .number()
      .int()
      .positive()
      .max(86400)
      .optional()
      .parse(String(formData.get("maxDurationSeconds") ?? "") || undefined)
    await mutate("sandboxes", "POST", {
      name,
      image,
      provider: provider === "none" ? undefined : provider,
      credentialId,
      maxDurationSeconds,
      command: ["/bin/sh", "-c"],
      args: ["trap : TERM INT; sleep infinity & wait"],
      workingDir: "/workspace",
      workspace: {
        ephemeral: true,
        mountPath: "/workspace",
        ...(gitUrl ? { git: { url: gitUrl, revision } } : {}),
      },
      network: {
        allowInternetWeb: true,
        allowDNS: true,
        blockClusterInternal: true,
        blockMetadataService: true,
      },
    })
    revalidatePath("/sandboxes")
    redirect(`/sandboxes/${encodeURIComponent(name)}`)
  } catch (error) {
    return failure(error)
  }
}

export async function sandboxAction(formData: FormData) {
  const name = sandboxName.parse(formData.get("name"))
  const action = z
    .enum(["suspend", "resume", "delete"])
    .parse(formData.get("action"))
  if (action === "delete") {
    await mutate(`sandboxes/${encodeURIComponent(name)}`, "DELETE")
    revalidatePath("/sandboxes")
    redirect("/sandboxes")
  }
  if (action === "suspend") {
    const sandbox = await buddyParsed(
      `sandboxes/${encodeURIComponent(name)}`,
      sandboxSchema
    )
    if (!canSuspendSandbox(sandbox)) {
      throw new BuddyError(
        "Suspension needs a writable persistent workspace.",
        400
      )
    }
  }
  await mutate(`sandboxes/${encodeURIComponent(name)}/${action}`, "POST")
  revalidatePath(`/sandboxes/${name}`)
}

export async function createTask(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const prompt = z
      .string()
      .trim()
      .min(1)
      .max(20000)
      .parse(formData.get("prompt"))
    const agentId = optionalId(formData.get("agentId"))
    const workspaceName = optionalName(formData.get("workspaceName"))
    const targetBranch = z
      .string()
      .trim()
      .max(200)
      .optional()
      .parse(String(formData.get("targetBranch") ?? "") || undefined)
    await mutate("tasks", "POST", {
      prompt,
      agentId,
      workspaceName,
      targetBranch,
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/tasks")
  redirect("/tasks")
}

export async function cancelTask(formData: FormData) {
  const id = resourceId.parse(formData.get("id"))
  await mutate(`tasks/${encodeURIComponent(id)}/cancel`, "POST")
  revalidatePath(`/tasks/${id}`)
}

export async function createAgent(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const name = z.string().trim().min(1).max(80).parse(formData.get("name"))
    const harnessId = z
      .string()
      .trim()
      .min(1)
      .max(120)
      .parse(formData.get("harnessId"))
    const modelName = z
      .string()
      .trim()
      .max(200)
      .optional()
      .parse(String(formData.get("modelName") ?? "") || undefined)
    const description = z
      .string()
      .trim()
      .max(500)
      .optional()
      .parse(String(formData.get("description") ?? "") || undefined)
    await mutate("agents", "POST", {
      name,
      harnessId,
      modelName,
      description,
      enabled: true,
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/agents")
  redirect("/agents")
}

export async function deleteAgent(formData: FormData) {
  const id = resourceId.parse(formData.get("id"))
  await mutate(`agents/${encodeURIComponent(id)}`, "DELETE")
  revalidatePath("/agents")
}

export async function updateAgent(
  _state: { error: string } | null,
  formData: FormData
) {
  const parsedId = resourceId.safeParse(formData.get("id"))
  if (!parsedId.success) return { error: "Invalid agent" }
  const id = parsedId.data
  try {
    const agent = await buddyParsed(
      `agents/${encodeURIComponent(id)}`,
      agentSchema
    )
    const access = await editorAccess()
    if (
      !canEditAgent({
        platformRole: access.platformRole,
        namespaceRole: access.namespaceRole,
        activeNamespace: access.activeNamespace,
        ownerKind: agent.ownerKind,
        ownerNamespace: agent.ownerNamespace,
      })
    ) {
      return { error: "You cannot edit this agent" }
    }
    const name = z.string().trim().min(1).max(80).parse(formData.get("name"))
    const harnessId = z
      .string()
      .trim()
      .min(1)
      .max(200)
      .parse(formData.get("harnessId"))
    const text = (key: string) =>
      z
        .string()
        .trim()
        .max(20000)
        .parse(String(formData.get(key) ?? ""))
    const count = (key: string) => {
      const raw = String(formData.get(key) ?? "").trim()
      if (!raw) return undefined
      return z.coerce.number().int().positive().parse(raw)
    }
    const enabled = z.enum(["true", "false"]).parse(formData.get("enabled"))
    const modelName = z
      .string()
      .trim()
      .max(200)
      .parse(String(formData.get("modelName") ?? ""))
    let credentialId: string | undefined
    if (agent.ownerKind !== "platform" && formData.has("credentialId")) {
      const raw = String(formData.get("credentialId") ?? "").trim()
      credentialId = raw ? resourceId.parse(raw) : ""
    }
    const maxSteps = count("maxSteps")
    const timeoutSeconds = count("timeoutSeconds")
    const verificationTimeoutSeconds = count("verificationTimeoutSeconds")
    await mutate(`agents/${encodeURIComponent(id)}`, "PATCH", {
      name,
      harnessId,
      modelName,
      description: text("description"),
      systemPrompt: text("systemPrompt"),
      verificationCommand: text("verificationCommand"),
      enabled: enabled === "true",
      ...(credentialId !== undefined ? { credentialId } : {}),
      ...(maxSteps !== undefined ? { maxSteps } : {}),
      ...(timeoutSeconds !== undefined ? { timeoutSeconds } : {}),
      ...(verificationTimeoutSeconds !== undefined
        ? { verificationTimeoutSeconds }
        : {}),
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/agents")
  revalidatePath(`/agents/${id}`)
  redirect(`/agents/${encodeURIComponent(id)}`)
}

export async function createThread(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const agentId = resourceId.parse(formData.get("agentId"))
    const title = z
      .string()
      .trim()
      .max(160)
      .optional()
      .parse(String(formData.get("title") ?? "") || undefined)
    const workspaceName = optionalName(formData.get("workspaceName"))
    const created = await buddyParsed("threads", threadSchema, {
      method: "POST",
      body: JSON.stringify({ agentId, title, workspaceName }),
    })
    revalidatePath("/threads")
    redirect(`/threads/${created.id}`)
  } catch (error) {
    return failure(error)
  }
}

export async function replyToThread(
  _state: { error: string } | null,
  formData: FormData
) {
  const threadId = resourceId.safeParse(formData.get("threadId"))
  if (!threadId.success) return { error: "Invalid thread" }
  try {
    const prompt = z
      .string()
      .trim()
      .min(1)
      .max(20000)
      .parse(formData.get("prompt"))
    await buddy("tasks", {
      method: "POST",
      headers: { "idempotency-key": crypto.randomUUID() },
      body: JSON.stringify({ prompt, threadId: threadId.data }),
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath(`/threads/${threadId.data}`)
  return null
}

export async function renameThread(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const id = resourceId.parse(formData.get("id"))
    const title = z.string().trim().min(1).max(200).parse(formData.get("title"))
    await mutate(`threads/${encodeURIComponent(id)}`, "PATCH", { title })
    revalidatePath(`/threads/${id}`)
    return null
  } catch (error) {
    return failure(error)
  }
}

export async function archiveThread(formData: FormData) {
  const id = resourceId.parse(formData.get("id"))
  await mutate(`threads/${encodeURIComponent(id)}`, "PATCH", {
    status: "archived",
  })
  revalidatePath(`/threads/${id}`)
}

export async function deleteThread(formData: FormData) {
  const id = resourceId.parse(formData.get("id"))
  await mutate(`threads/${encodeURIComponent(id)}`, "DELETE")
  revalidatePath("/threads")
  redirect("/threads")
}

export async function saveCredential(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const service = z
      .string()
      .trim()
      .min(1)
      .max(80)
      .parse(formData.get("service"))
    const value = z.string().min(1).max(8192).parse(formData.get("value"))
    const name = z
      .string()
      .trim()
      .max(80)
      .optional()
      .parse(String(formData.get("name") ?? "") || undefined)
    const defaultModel = z
      .string()
      .trim()
      .max(200)
      .optional()
      .parse(String(formData.get("defaultModel") ?? "") || undefined)
    await mutate(`credentials/${encodeURIComponent(service)}`, "PUT", {
      value,
      name,
      defaultModel,
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/credentials")
  redirect("/credentials")
}

export async function deleteCredential(formData: FormData) {
  const id = resourceId.parse(formData.get("id"))
  await buddy(`credentials?id=${encodeURIComponent(id)}`, { method: "DELETE" })
  revalidatePath("/credentials")
}

export async function saveGitCredential(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const repository = z.string().trim().url().parse(formData.get("repository"))
    const value = z.string().min(1).max(8192).parse(formData.get("value"))
    await buddy(
      `git-credentials?repository=${encodeURIComponent(repository)}`,
      {
        method: "PUT",
        body: JSON.stringify({ value }),
      }
    )
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/credentials")
  redirect("/credentials")
}

export async function createNamespace(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const displayName = z
      .string()
      .trim()
      .min(1)
      .max(80)
      .parse(formData.get("displayName"))
    await mutate("namespaces", "POST", { displayName })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/namespaces")
  redirect("/namespaces")
}

export async function revokeToken(formData: FormData) {
  const id = resourceId.parse(formData.get("id"))
  await mutate(`auth/tokens/${encodeURIComponent(id)}`, "DELETE")
  revalidatePath("/tokens")
}

function optionalId(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim()
  return text ? resourceId.parse(text) : undefined
}

function optionalName(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim()
  return text ? sandboxName.parse(text) : undefined
}
