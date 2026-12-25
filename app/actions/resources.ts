"use server"

import { canManageMarketplaceNamespace } from "@/lib/marketplace/authorization"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { canEditAgent, editorAccess } from "@/lib/agent-access"
import { buddy, buddyParsed, BuddyError, readBuddyError } from "@/lib/buddy"
import { resourceId, sandboxName } from "@/lib/names"
import { canSuspendSandbox } from "@/lib/sandbox"
import {
  agentSchema,
  sandboxSchema,
  taskListSchema,
  threadSchema,
  whoamiSchema,
} from "@/lib/schemas"

function failure(error: unknown): { error: string } {
  if (error instanceof BuddyError) {
    return { error: readBuddyError(error, "Request failed") }
  }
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
    const sandboxBody = String(formData.get("sandboxBody") ?? "").trim()
    if (sandboxBody) {
      const body = z
        .record(z.string(), z.unknown())
        .parse(JSON.parse(sandboxBody))
      const name = sandboxName.parse(String(body.name ?? ""))
      await mutate("sandboxes", "POST", body)
      revalidatePath("/sandboxes")
      redirect(`/sandboxes/${encodeURIComponent(name)}`)
    }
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
  try {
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
        return {
          error: "Suspension needs a writable persistent workspace.",
        }
      }
    }
    await mutate(`sandboxes/${encodeURIComponent(name)}/${action}`, "POST")
    revalidatePath(`/sandboxes/${name}`)
    return null
  } catch (error) {
    return failure(error)
  }
}

function optionalPositiveInt(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim()
  if (!raw) return undefined
  return z.coerce.number().int().positive().parse(raw)
}

const taskBatchSize = 100

export async function loadTasks(offset: number) {
  const parsedOffset = z.coerce.number().int().nonnegative().safeParse(offset)
  if (!parsedOffset.success) return { error: "Invalid offset" }
  try {
    const data = await buddyParsed(
      `tasks?limit=${taskBatchSize}&offset=${parsedOffset.data}`,
      taskListSchema
    )
    return { tasks: data.tasks ?? [] }
  } catch (error) {
    return failure(error)
  }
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
    const credentialId = optionalId(formData.get("credentialId"))
    const modelName = z
      .string()
      .trim()
      .max(200)
      .optional()
      .parse(String(formData.get("modelName") ?? "") || undefined)
    const maxAttempts = optionalPositiveInt(formData.get("maxAttempts"))
    const maxTotalTokens = optionalPositiveInt(formData.get("maxTotalTokens"))
    const maxCostCents = optionalPositiveInt(formData.get("maxCostCents"))
    const maxTurns = optionalPositiveInt(formData.get("maxTurns"))
    const testOracleRaw = String(formData.get("testOracle") ?? "").trim()
    const testOracle = testOracleRaw
      ? testOracleRaw
          .split(/[\n,]/)
          .map((item) => item.trim())
          .filter(Boolean)
      : undefined
    const keyRaw = String(formData.get("idempotencyKey") ?? "").trim()
    const idempotency =
      z.string().trim().min(8).max(128).safeParse(keyRaw).data ??
      crypto.randomUUID()
    await buddy("tasks", {
      method: "POST",
      headers: { "idempotency-key": idempotency },
      body: JSON.stringify({
        prompt,
        agentId,
        workspaceName,
        targetBranch,
        ...(credentialId ? { credentialId } : {}),
        ...(modelName ? { modelName } : {}),
        ...(maxAttempts !== undefined ? { maxAttempts } : {}),
        ...(maxTotalTokens !== undefined ? { maxTotalTokens } : {}),
        ...(maxCostCents !== undefined ? { maxCostCents } : {}),
        ...(maxTurns !== undefined ? { maxTurns } : {}),
        ...(testOracle?.length ? { testOracle } : {}),
      }),
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/tasks")
  redirect("/tasks")
}

export async function cancelTask(formData: FormData) {
  try {
    const id = resourceId.parse(formData.get("id"))
    await mutate(`tasks/${encodeURIComponent(id)}/cancel`, "POST")
    revalidatePath("/tasks")
    revalidatePath(`/tasks/${id}`)
    return { ok: true as const }
  } catch (error) {
    return failure(error)
  }
}

async function createAgentAction(
  formData: FormData,
  forceNamespaceOwnership: boolean
) {
  try {
    const name = z.string().trim().min(1).max(80).parse(formData.get("name"))
    const harnessId = z
      .string()
      .trim()
      .min(1)
      .max(200)
      .parse(formData.get("harnessId"))
    const text = (key: string, max = 20000) =>
      z
        .string()
        .trim()
        .max(max)
        .optional()
        .parse(String(formData.get(key) ?? "") || undefined)
    const count = (key: string) => {
      const raw = String(formData.get(key) ?? "").trim()
      if (!raw) return undefined
      return z.coerce.number().int().positive().parse(raw)
    }
    const access = forceNamespaceOwnership
      ? await buddyParsed("auth/whoami", whoamiSchema).then((identity) => ({
          platformRole: identity.role,
          namespaceRole: identity.activeNamespaceRole,
          activeNamespace: identity.activeNamespace || identity.namespace || "",
        }))
      : await editorAccess()
    if (forceNamespaceOwnership && !access.activeNamespace) {
      return { error: "Choose an active namespace before adding this agent." }
    }
    if (
      forceNamespaceOwnership &&
      !canManageMarketplaceNamespace(
        {
          activeNamespace: access.activeNamespace,
          activeNamespaceRole: access.namespaceRole,
        },
        access.activeNamespace
      )
    ) {
      return {
        error: "Only a namespace owner or admin can add marketplace agents.",
      }
    }
    const ownerKindRaw = String(formData.get("ownerKind") ?? "").trim()
    const ownerKind =
      !forceNamespaceOwnership &&
      access.platformRole === "admin" &&
      ownerKindRaw === "platform"
        ? "platform"
        : access.activeNamespace
          ? "namespace"
          : undefined
    const credentialRaw = String(formData.get("credentialId") ?? "").trim()
    const credentialId =
      ownerKind === "platform"
        ? undefined
        : credentialRaw
          ? resourceId.parse(credentialRaw)
          : undefined
    const modelName = text("modelName", 200)
    const description = text("description")
    const systemPrompt = text("systemPrompt")
    const verificationCommand = text("verificationCommand")
    const maxSteps = count("maxSteps")
    const timeoutSeconds = count("timeoutSeconds")
    const verificationTimeoutSeconds = count("verificationTimeoutSeconds")
    const requestedId = String(formData.get("id") ?? "").trim()
    const customId =
      !forceNamespaceOwnership && requestedId
        ? resourceId.parse(requestedId)
        : undefined
    await mutate("agents", "POST", {
      ...(customId ? { id: customId } : {}),
      name,
      harnessId,
      ...(modelName ? { modelName } : {}),
      ...(description ? { description } : {}),
      ...(systemPrompt ? { systemPrompt } : {}),
      ...(verificationCommand ? { verificationCommand } : {}),
      ...(ownerKind
        ? {
            ownerKind,
            ...(ownerKind === "namespace" && access.activeNamespace
              ? { ownerNamespace: access.activeNamespace }
              : {}),
          }
        : {}),
      ...(credentialId ? { credentialId } : {}),
      ...(maxSteps !== undefined ? { maxSteps } : {}),
      ...(timeoutSeconds !== undefined ? { timeoutSeconds } : {}),
      ...(verificationTimeoutSeconds !== undefined
        ? { verificationTimeoutSeconds }
        : {}),
      enabled: true,
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/agents")
  redirect("/agents")
}

export async function createAgent(
  _state: { error: string } | null,
  formData: FormData
) {
  return createAgentAction(formData, false)
}

export async function createMarketplaceAgent(
  _state: { error: string } | null,
  formData: FormData
) {
  return createAgentAction(formData, true)
}

export async function deleteAgent(formData: FormData) {
  try {
    const id = resourceId.parse(formData.get("id"))
    await mutate(`agents/${encodeURIComponent(id)}`, "DELETE")
    revalidatePath("/agents")
    return null
  } catch (error) {
    return failure(error)
  }
}

export async function setAgentEnabled(id: string, enabled: boolean) {
  const parsedId = resourceId.safeParse(id)
  if (!parsedId.success) return { error: "Invalid agent" }
  try {
    const agent = await buddyParsed(
      `agents/${encodeURIComponent(parsedId.data)}`,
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
    await mutate(`agents/${encodeURIComponent(parsedId.data)}`, "PATCH", {
      enabled,
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/agents")
  revalidatePath(`/agents/${parsedId.data}`)
  return null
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
    const idempotencyKey = z
      .string()
      .uuid()
      .optional()
      .parse(formData.get("idempotencyKey") || undefined)
    await buddy("tasks", {
      method: "POST",
      headers: { "idempotency-key": idempotencyKey ?? crypto.randomUUID() },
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

export async function restoreThread(formData: FormData) {
  const id = resourceId.parse(formData.get("id"))
  await mutate(`threads/${encodeURIComponent(id)}`, "PATCH", {
    status: "active",
  })
  revalidatePath(`/threads/${id}`)
}

export async function deleteThread(formData: FormData) {
  const id = resourceId.parse(formData.get("id"))
  await mutate(`threads/${encodeURIComponent(id)}`, "DELETE")
  revalidatePath("/threads")
  redirect("/threads")
}

function optionalLimit(value: FormDataEntryValue | null) {
  const raw = String(value ?? "").trim()
  if (!raw) return 0
  return z.coerce.number().int().nonnegative().parse(raw)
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
    const name = z.string().trim().min(1).max(63).parse(formData.get("name"))
    const defaultModel = z
      .string()
      .trim()
      .max(128)
      .optional()
      .parse(String(formData.get("defaultModel") ?? "") || undefined)
    const baseUrl = z
      .string()
      .trim()
      .max(500)
      .optional()
      .parse(String(formData.get("baseUrl") ?? "") || undefined)
    const authType = z
      .string()
      .trim()
      .max(120)
      .optional()
      .parse(String(formData.get("authType") ?? "") || undefined)
    const apiMode = z
      .enum(["auto", "responses", "chat_completions"])
      .optional()
      .parse(String(formData.get("apiMode") ?? "") || undefined)
    await mutate(
      `credentials/${encodeURIComponent(service)}?scope=namespace`,
      "PUT",
      {
        value,
        name,
        ...(defaultModel ? { defaultModel } : {}),
        ...(baseUrl ? { baseUrl } : {}),
        ...(service === "openai" && apiMode ? { apiMode } : {}),
        ...(authType ? { authType } : {}),
        requestsPerMinute: optionalLimit(formData.get("requestsPerMinute")),
        tokensPerMinute: optionalLimit(formData.get("tokensPerMinute")),
        maxConcurrent: optionalLimit(formData.get("maxConcurrent")),
      }
    )
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/credentials")
  return null
}

export async function updateCredential(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const id = resourceId.parse(formData.get("id"))
    const name = z.string().trim().min(1).max(63).parse(formData.get("name"))
    const valueRaw = String(formData.get("value") ?? "").trim()
    const defaultModel = String(formData.get("defaultModel") ?? "").trim()
    const baseUrl = String(formData.get("baseUrl") ?? "").trim()
    const authType = String(formData.get("authType") ?? "").trim()
    const apiMode = String(formData.get("apiMode") ?? "").trim()
    const payload: Record<string, unknown> = {
      name,
      authType,
      requestsPerMinute: optionalLimit(formData.get("requestsPerMinute")),
      tokensPerMinute: optionalLimit(formData.get("tokensPerMinute")),
      maxConcurrent: optionalLimit(formData.get("maxConcurrent")),
      baseUrl,
      defaultModel,
    }
    if (apiMode) payload.apiMode = apiMode
    if (valueRaw) payload.value = valueRaw
    await buddy(`credentials?id=${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    })
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/credentials")
  return null
}

export async function deleteCredential(formData: FormData) {
  try {
    const repository = String(formData.get("repository") ?? "").trim()
    if (repository) {
      await buddy(
        `git-credentials?repository=${encodeURIComponent(repository)}&scope=namespace`,
        { method: "DELETE" }
      )
    } else {
      const id = resourceId.parse(formData.get("id"))
      await buddy(`credentials?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      })
    }
    revalidatePath("/credentials")
    return null
  } catch (error) {
    return failure(error)
  }
}

export async function saveGitCredential(
  _state: { error: string } | null,
  formData: FormData
) {
  try {
    const repository = z.string().trim().url().parse(formData.get("repository"))
    const value = z.string().min(1).max(8192).parse(formData.get("value"))
    await buddy(
      `git-credentials?repository=${encodeURIComponent(repository)}&scope=namespace`,
      {
        method: "PUT",
        body: JSON.stringify({ value }),
      }
    )
  } catch (error) {
    return failure(error)
  }
  revalidatePath("/credentials")
  return null
}

export async function revokeToken(formData: FormData) {
  try {
    const id = resourceId.parse(formData.get("id"))
    const current = formData.get("current") === "true"
    await mutate(`auth/tokens/${encodeURIComponent(id)}`, "DELETE")
    if (current) redirect("/login")
    revalidatePath("/tokens")
    return null
  } catch (error) {
    return failure(error)
  }
}

function optionalId(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim()
  return text ? resourceId.parse(text) : undefined
}

function optionalName(value: FormDataEntryValue | null) {
  const text = String(value ?? "").trim()
  return text ? sandboxName.parse(text) : undefined
}
