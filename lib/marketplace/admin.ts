import "server-only"

import { adminClient } from "@/lib/amplify/admin"
import { z } from "zod"
import {
  marketplaceCreateDraftInputSchema,
  marketplaceDraftRecordSchema,
  marketplaceTimestampSchema,
  marketplaceVersionSnapshotSchema,
} from "@/lib/marketplace/schemas"

const actor = z.string().trim().min(1).max(200)
const sourceSnapshotSchema = z.object({
  name: z.string().max(80),
  description: z.string().max(12000),
  harnessId: z.string().max(80),
  modelName: z.string().max(200).nullable(),
  systemPrompt: z.string().max(20000),
  maxSteps: z.number().int().positive().max(100),
  timeoutSeconds: z.number().int().positive().max(3600),
  updatedAt: marketplaceTimestampSchema.nullable(),
})
export type MarketplaceDraft = z.infer<typeof marketplaceDraftRecordSchema>

const draftFields =
  "id,slug,status,revision,source_agent_id,source_namespace,source_agent_updated_at,source_snapshot,created_by,updated_by,publisher_name,name,summary,description,tags,harness_ids,model_name,system_prompt,max_steps,timeout_seconds,version,release_notes,created_at,updated_at"

export class DraftConflict extends Error {}

function resultError(
  error: { message: string; code?: string } | null,
  context: string
) {
  if (error?.code === "40001" || error?.code === "23505")
    throw new DraftConflict(context)
  if (error) throw new Error(context)
}

export async function listNamespaceMarketplaceDrafts(namespace: string) {
  const client = adminClient()
  const drafts: (MarketplaceDraft & { liveVersion: string | null })[] = []
  for (let offset = 0; ; offset += 50) {
    const { data, error } = await client
      .from("marketplace_agent_drafts")
      .select(draftFields)
      .eq("source_namespace", actor.parse(namespace))
      .order("updated_at", { ascending: false })
      .order("id")
      .range(offset, offset + 49)
    resultError(error, "Could not load listings")
    const rows = z.array(marketplaceDraftRecordSchema).parse(data ?? [])
    if (!rows.length) break
    const live = await client
      .from("marketplace_agent_listings")
      .select("slug,version")
      .eq("status", "published")
      .in(
        "slug",
        rows.map((row) => row.slug)
      )
    resultError(live.error, "Could not load published versions")
    const versions = new Map(live.data?.map((row) => [row.slug, row.version]))
    drafts.push(
      ...rows.map((row) => ({
        ...row,
        liveVersion: versions.get(row.slug) ?? null,
      }))
    )
    if (rows.length < 50) break
  }
  return drafts
}

export async function listMarketplaceVersions(slug: string, namespace: string) {
  const { data, error } = await adminClient()
    .from("marketplace_agent_versions")
    .select("version,published_at,release_notes")
    .eq("source_namespace", actor.parse(namespace))
    .eq("listing_slug", slug)
    .order("published_at", { ascending: false })
    .limit(50)
  resultError(error, "Could not load versions")
  return data ?? []
}

export async function getMarketplaceDraft(
  value: string,
  namespace: string,
  field: "id" | "slug" | "source_agent_id" = "id"
) {
  const { data, error } = await adminClient()
    .from("marketplace_agent_drafts")
    .select(draftFields)
    .eq("source_namespace", actor.parse(namespace))
    .eq(field, value)
    .maybeSingle()
  resultError(error, "Could not load draft")
  return data ? marketplaceDraftRecordSchema.parse(data) : null
}

export async function discardMarketplaceDraft(input: {
  id: string
  actorSubject: string
  expectedRevision: number
}) {
  const { error } = await adminClient().rpc("marketplace_discard_draft", {
    p_draft_id: z.uuid().parse(input.id),
    p_actor: actor.parse(input.actorSubject),
    p_expected_revision: z
      .number()
      .int()
      .positive()
      .parse(input.expectedRevision),
  })
  resultError(error, "Could not discard draft")
}

/**
 * Submit through the atomic SQL publisher. The server action must freshly
 * verify namespace owner/admin permission and the expected draft revision first.
 */
export async function publishMarketplaceDraft(input: {
  id: string
  actorSubject: string
  expectedRevision: number
}) {
  const id = z.string().uuid().parse(input.id)
  const actorSubject = actor.parse(input.actorSubject)
  const expectedRevision = z
    .number()
    .int()
    .positive()
    .parse(input.expectedRevision)
  const { data, error } = await adminClient().rpc("marketplace_publish_draft", {
    p_draft_id: id,
    p_actor: actorSubject,
    p_expected_revision: expectedRevision,
  })
  resultError(error, "Could not publish marketplace draft")
  const rows = z
    .array(
      z.object({
        slug: z.string(),
        version: z.string(),
        published_at: marketplaceTimestampSchema,
      })
    )
    .parse(data ?? [data])
  return rows[0] ?? null
}

export async function createMarketplaceDraft(
  input: z.input<typeof marketplaceCreateDraftInputSchema> & {
    actorSubject: string
    sourceSnapshot: z.input<typeof sourceSnapshotSchema>
    expectedRevision: number
    existingSlug?: string
  }
) {
  const actorSubject = actor.parse(input.actorSubject)
  const draft = marketplaceCreateDraftInputSchema.parse({
    sourceAgentId: input.sourceAgentId,
    publisherName: input.publisherName,
    sourceNamespace: input.sourceNamespace,
    sourceAgentUpdatedAt: input.sourceAgentUpdatedAt,
    name: input.name,
    summary: input.summary,
    description: input.description,
    tags: input.tags,
    harnessIds: input.harnessIds,
    modelName: input.modelName,
    systemPrompt: input.systemPrompt,
    maxSteps: input.maxSteps,
    timeoutSeconds: input.timeoutSeconds,
    version: input.version,
    releaseNotes: input.releaseNotes,
  })
  const sourceSnapshot = sourceSnapshotSchema.parse(input.sourceSnapshot)
  const { data, error } = await adminClient().rpc("marketplace_create_draft", {
    p_actor: actorSubject,
    p_expected_revision: input.expectedRevision,
    p_slug: input.existingSlug
      ? z.string().trim().min(1).max(100).parse(input.existingSlug)
      : "",
    p_source_agent_id: draft.sourceAgentId,
    p_source_namespace: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .parse(input.sourceNamespace),
    p_source_agent_updated_at: input.sourceAgentUpdatedAt ?? "",
    p_source_snapshot: sourceSnapshot,
    p_publisher_name: draft.publisherName,
    p_name: draft.name,
    p_summary: draft.summary,
    p_description: draft.description,
    p_tags: draft.tags,
    p_harness_ids: draft.harnessIds,
    p_model_name: draft.modelName ?? "",
    p_system_prompt: draft.systemPrompt,
    p_max_steps: draft.maxSteps,
    p_timeout_seconds: draft.timeoutSeconds,
    p_version: draft.version,
    p_release_notes: draft.releaseNotes,
  })
  resultError(error, "Could not create marketplace draft")
  const result = z
    .array(
      z.object({
        id: z.string().uuid(),
        slug: z.string(),
        revision: z.number().int(),
      })
    )
    .parse(Array.isArray(data) ? data : [data])[0]
  if (!result) throw new Error("Marketplace draft was not created")
  return result
}

export async function getLatestMarketplaceVersionSnapshot(
  slug: string,
  namespace: string
) {
  const { data, error } = await adminClient()
    .from("marketplace_agent_versions")
    .select(
      "source_agent_id,source_namespace,source_agent_updated_at,source_snapshot,version,published_at,name,summary,description,tags,harness_ids,model_name,system_prompt,max_steps,timeout_seconds"
    )
    .eq("source_namespace", z.string().min(1).parse(namespace))
    .eq("listing_slug", z.string().trim().min(1).max(100).parse(slug))
    .order("published_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  resultError(error, "Could not load marketplace version snapshot")
  if (!data) return null
  const raw = data as Record<string, unknown>
  const row = marketplaceVersionSnapshotSchema.parse({
    sourceAgentId: raw.source_agent_id,
    sourceNamespace: raw.source_namespace,
    sourceAgentUpdatedAt: raw.source_agent_updated_at,
    sourceSnapshot: raw.source_snapshot,
    version: raw.version,
    publishedAt: raw.published_at,
    name: raw.name,
    summary: raw.summary,
    description: raw.description,
    tags: raw.tags,
    harnessIds: raw.harness_ids,
    modelName: raw.model_name,
    systemPrompt: raw.system_prompt,
    maxSteps: raw.max_steps,
    timeoutSeconds: raw.timeout_seconds,
  })
  const legacySnapshot = {
    name: row.name,
    description: row.description,
    harnessId: row.harnessIds[0] ?? "",
    modelName: row.modelName,
    systemPrompt: row.systemPrompt,
    maxSteps: row.maxSteps,
    timeoutSeconds: row.timeoutSeconds,
    updatedAt: row.sourceAgentUpdatedAt?.toISOString() ?? null,
  }
  const sourceSnapshot = sourceSnapshotSchema.safeParse(row.sourceSnapshot)
  return {
    sourceAgentId: row.sourceAgentId,
    sourceNamespace: row.sourceNamespace,
    sourceAgentUpdatedAt: row.sourceAgentUpdatedAt?.toISOString() ?? null,
    sourceSnapshot: sourceSnapshot.success
      ? sourceSnapshot.data
      : legacySnapshot,
    version: row.version,
    publishedAt: row.publishedAt.toISOString(),
    name: row.name,
    summary: row.summary,
    description: row.description,
    tags: row.tags,
    harnessIds: row.harnessIds,
    modelName: row.modelName,
    systemPrompt: row.systemPrompt,
    maxSteps: row.maxSteps,
    timeoutSeconds: row.timeoutSeconds,
  }
}

export async function withdrawMarketplaceDraft(input: {
  id: string
  actorSubject: string
  expectedRevision: number
}) {
  const { data, error } = await adminClient().rpc(
    "marketplace_withdraw_draft",
    {
      p_draft_id: z.string().uuid().parse(input.id),
      p_actor: actor.parse(input.actorSubject),
      p_expected_revision: z
        .number()
        .int()
        .positive()
        .parse(input.expectedRevision),
    }
  )
  resultError(error, "Could not withdraw marketplace listing")
  return data
}
