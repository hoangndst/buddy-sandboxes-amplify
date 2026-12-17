"use server"

import { randomUUID } from "node:crypto"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { buddyParsed } from "@/lib/buddy"

import { marketplaceHarnesses } from "@/lib/marketplace/compatibility"
import { normalizeTags } from "@/lib/marketplace/tags"
import { containsCredential, normalizeText } from "@/lib/marketplace/content"
import { namespaceHeader } from "@/lib/namespace"
import {
  createMarketplaceDraft as createDraft,
  getMarketplaceDraft,
  DraftConflict,
  discardMarketplaceDraft,
  publishMarketplaceDraft,
  withdrawMarketplaceDraft as withdrawDraft,
} from "@/lib/marketplace/admin"
import { agentSchema, whoamiSchema } from "@/lib/schemas"
import {
  marketplaceDraftInputSchema,
  marketplaceDraftStateSchema,
  marketplaceTimestampSchema,
} from "@/lib/marketplace/schemas"
import {
  canManageMarketplaceNamespace,
  canPublishMarketplaceAgent,
} from "@/lib/marketplace/authorization"

async function verifiedActor() {
  const identity = await buddyParsed("auth/whoami", whoamiSchema)
  if (!identity.user?.trim())
    throw new Error("Sign in to manage marketplace listings")
  return identity
}

export async function createMarketplaceDraft(formData: FormData): Promise<{
  error?:
    | "summary"
    | "tags"
    | "details"
    | "save"
    | "sensitive"
    | "conflict"
    | "compatibility"
}> {
  const identity = await verifiedActor()
  const sourceAgentIdResult = z
    .string()
    .trim()
    .min(1)
    .max(200)
    .safeParse(formData.get("sourceAgentId"))
  if (!sourceAgentIdResult.success) return { error: "details" }
  const sourceAgentId = sourceAgentIdResult.data
  const activeNamespace = identity.activeNamespace || identity.namespace
  if (
    !activeNamespace ||
    !canManageMarketplaceNamespace(identity, activeNamespace)
  )
    return { error: "save" }
  const agent = await buddyParsed(
    `agents/${encodeURIComponent(sourceAgentId)}`,
    agentSchema,
    { namespace: namespaceHeader(activeNamespace) }
  )
  if (
    agent.id !== sourceAgentId ||
    !canPublishMarketplaceAgent(identity, agent)
  )
    return { error: "save" }
  const formFields = z
    .object({
      name: z.string(),
      summary: z.string(),
      description: z.string(),
      tags: z.string().trim().min(1).max(300).transform(normalizeTags),
      systemPrompt: z.string(),
      version: z.string(),
      releaseNotes: z.string(),
    })
    .safeParse({
      name: formData.get("name"),
      summary: formData.get("summary"),
      description: formData.get("description"),
      tags: formData.get("tags"),
      systemPrompt: formData.get("systemPrompt"),
      version: formData.get("version"),
      releaseNotes: formData.get("releaseNotes"),
    })
  if (!formFields.success) return { error: "details" }

  const sourceUpdatedAt = agent.updatedAt ?? null
  const rawUpdateSlug = String(formData.get("updateSlug") ?? "").trim()
  const updateSlugResult = z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(100)
    .optional()
    .safeParse(rawUpdateSlug || undefined)
  if (!updateSlugResult.success) return { error: "details" }
  const updateSlug = updateSlugResult.data
  const revision = z.coerce
    .number()
    .int()
    .nonnegative()
    .safeParse(formData.get("revision"))
  if (!revision.success || Boolean(updateSlug) !== Boolean(revision.data))
    return { error: "conflict" }
  const previous = updateSlug
    ? await getMarketplaceDraft(updateSlug, activeNamespace, "slug")
    : null
  if (
    updateSlug &&
    (previous?.source_agent_id !== agent.id ||
      previous.revision !== revision.data)
  )
    return { error: "conflict" }
  const choices = await marketplaceHarnesses(agent.harnessId)
  const harnessIds =
    formData.has("compatibilitySelector") || formData.has("harnessIds")
      ? [...new Set(formData.getAll("harnessIds"))]
      : (previous?.harness_ids ?? [agent.harnessId])
  if (
    !harnessIds.length ||
    harnessIds.length > 8 ||
    harnessIds.some((id) => !choices.some((choice) => choice.id === id))
  )
    return { error: "compatibility" }
  const parsedResult = marketplaceDraftInputSchema.safeParse({
    ...formFields.data,
    summary: normalizeText(formFields.data.summary),
    description: normalizeText(formFields.data.description),
    systemPrompt: normalizeText(formFields.data.systemPrompt),
    harnessIds,
    modelName: agent.modelName || null,
    maxSteps: agent.maxSteps || 30,
    timeoutSeconds: agent.timeoutSeconds || 1800,
  })
  if (!parsedResult.success) {
    const summaryIsTooLong = parsedResult.error.issues.some(
      (issue) => issue.path[0] === "summary" && issue.code === "too_big"
    )
    const tagsAreInvalid = parsedResult.error.issues.some(
      (issue) => issue.path[0] === "tags"
    )
    return {
      error: summaryIsTooLong ? "summary" : tagsAreInvalid ? "tags" : "details",
    }
  }
  const parsed = parsedResult.data
  if (
    containsCredential([
      parsed,
      agent.name,
      agent.description,
      agent.systemPrompt,
    ])
  )
    return { error: "sensitive" }
  const sourceAgentUpdatedAtResult = marketplaceTimestampSchema
    .nullable()
    .safeParse(sourceUpdatedAt)
  if (!sourceAgentUpdatedAtResult.success) return { error: "details" }
  const sourceAgentUpdatedAt = sourceAgentUpdatedAtResult.data
  let draft
  try {
    draft = await createDraft({
      ...parsed,
      existingSlug: updateSlug,
      expectedRevision: revision.data,
      publisherName: identity.user!,
      sourceAgentId: agent.id,
      sourceNamespace: activeNamespace,
      sourceAgentUpdatedAt,
      sourceSnapshot: {
        name: agent.name,
        description: agent.description ?? "",
        harnessId: agent.harnessId,
        modelName: agent.modelName || null,
        systemPrompt: agent.systemPrompt || "",
        maxSteps: agent.maxSteps || 30,
        timeoutSeconds: agent.timeoutSeconds || 1800,
        updatedAt: sourceAgentUpdatedAt,
      },
      actorSubject: identity.user!,
    })
  } catch (error) {
    return { error: error instanceof DraftConflict ? "conflict" : "save" }
  }
  revalidatePath("/marketplace/manage")
  redirect(`/marketplace/manage?created=${encodeURIComponent(draft.slug)}`)
}

async function changeListing(
  formData: FormData,
  action: "publish" | "withdraw" | "discard"
) {
  const operationId = randomUUID()
  const startedAt = performance.now()
  const timings: Record<string, number> = {}
  let stage = "verify_actor"
  const identity = await verifiedActor()
  const namespace = identity.activeNamespace || identity.namespace
  const failure = "/marketplace/manage?error=" + action
  const state = marketplaceDraftStateSchema.safeParse({
    id: formData.get("id"),
    revision: Number(formData.get("revision")),
  })
  if (
    !state.success ||
    !namespace ||
    !canManageMarketplaceNamespace(identity, namespace)
  )
    redirect(failure)
  const { id, revision } = state.data
  const publishing = action === "publish"
  try {
    stage = "load_draft"
    let stageStartedAt = performance.now()
    const draft = await getMarketplaceDraft(id, namespace)
    timings.loadDraftMs = Math.round(performance.now() - stageStartedAt)
    if (
      draft?.source_namespace === namespace &&
      draft.revision === revision &&
      (action === "withdraw"
        ? draft.status !== "withdrawn"
        : draft.status === "draft")
    ) {
      if (publishing) {
        if (!draft.source_agent_id || containsCredential(draft))
          throw new Error("Check draft content")
        stage = "verify_source_agent"
        stageStartedAt = performance.now()
        const source = await buddyParsed(
          "agents/" + encodeURIComponent(draft.source_agent_id),
          agentSchema,
          { namespace: namespaceHeader(namespace) }
        )
        timings.verifySourceAgentMs = Math.round(
          performance.now() - stageStartedAt
        )
        if (
          source.id !== draft.source_agent_id ||
          !canPublishMarketplaceAgent(identity, source)
        )
          throw new Error("Source is unavailable")
      }
      const mutate = publishing
        ? publishMarketplaceDraft
        : action === "discard"
          ? discardMarketplaceDraft
          : withdrawDraft
      stage = publishing
        ? "publish_database_rpc"
        : action === "discard"
          ? "discard_database_rpc"
          : "withdraw_database_rpc"
      stageStartedAt = performance.now()
      await mutate({
        id,
        actorSubject: identity.user,
        expectedRevision: revision,
      })
      timings.mutateMs = Math.round(performance.now() - stageStartedAt)
    } else {
      throw new Error("Listing is unavailable or has changed")
    }
  } catch (error) {
    console.error(
      JSON.stringify({
        event: "marketplace.listing_mutation.failed",
        operationId,
        action,
        stage,
        errorName: error instanceof Error ? error.name : "UnknownError",
        durationMs: Math.round(performance.now() - startedAt),
        timings,
      })
    )
    redirect(failure)
  }
  console.info(
    JSON.stringify({
      event: "marketplace.listing_mutation.succeeded",
      operationId,
      action,
      durationMs: Math.round(performance.now() - startedAt),
      timings,
    })
  )
  revalidatePath("/marketplace", "layout")
  redirect(
    publishing
      ? "/marketplace/manage?status=published"
      : action === "discard"
        ? "/marketplace/manage?status=discarded"
        : "/marketplace/manage?status=withdrawn"
  )
}

export async function publishMarketplaceDraftAction(formData: FormData) {
  return changeListing(formData, "publish")
}

export async function withdrawMarketplaceListingAction(formData: FormData) {
  return changeListing(formData, "withdraw")
}

export async function discardMarketplaceDraftAction(formData: FormData) {
  return changeListing(formData, "discard")
}
