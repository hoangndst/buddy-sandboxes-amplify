import "server-only"

import { z } from "zod"

import { amplifyAdmin, amplifyAnon, amplifyConfigured } from "@/lib/amplify"

export const labKinds = ["report", "arena", "evidence", "security"] as const
export type LabKind = (typeof labKinds)[number]

export const labRecordSchema = z.object({
  id: z.string(),
  slug: z.string(),
  kind: z.enum(labKinds),
  title: z.string(),
  summary: z.string(),
  payload: z.record(z.string(), z.any()).catch({}),
  source_task_id: z.string().nullable().optional(),
  source_execution_id: z.string().nullable().optional(),
  source_namespace: z.string().nullable().optional(),
  publisher_label: z.string().default(""),
  is_public: z.boolean(),
  published_at: z.string(),
  updated_at: z.string().optional(),
})

export type LabRecord = z.infer<typeof labRecordSchema>

export function slugify(input: string) {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
  const suffix = Math.random().toString(36).slice(2, 8)
  return `${base || "record"}-${suffix}`
}

export async function listLabRecords(kind?: LabKind) {
  if (!amplifyConfigured()) return [] as LabRecord[]
  let query = amplifyAnon()
    .from("lab_records")
    .select("*")
    .eq("is_public", true)
    .order("published_at", { ascending: false })
    .limit(100)
  if (kind) query = query.eq("kind", kind)
  const { data, error } = await query
  if (error) throw new Error(error.message || "Failed to list lab records")
  return z.array(labRecordSchema).parse(data ?? [])
}

export async function getLabRecord(slug: string) {
  if (!amplifyConfigured()) return null
  const { data, error } = await amplifyAnon()
    .from("lab_records")
    .select("*")
    .eq("slug", slug)
    .eq("is_public", true)
    .maybeSingle()
  if (error) throw new Error(error.message || "Failed to load lab record")
  if (!data) return null
  return labRecordSchema.parse(data)
}

export type PublishLabInput = {
  kind: LabKind
  title: string
  summary?: string
  payload: Record<string, unknown>
  sourceTaskId?: string
  sourceExecutionId?: string
  sourceNamespace?: string
  publisherLabel?: string
  slug?: string
}

export async function publishLabRecord(input: PublishLabInput) {
  if (!amplifyConfigured()) {
    throw new Error("AMPLIFY_BACKEND_URL is not configured")
  }
  const slug = input.slug?.trim() || slugify(input.title)
  const row = {
    slug,
    kind: input.kind,
    title: input.title.trim(),
    summary: (input.summary ?? "").trim(),
    payload: input.payload,
    source_task_id: input.sourceTaskId ?? null,
    source_execution_id: input.sourceExecutionId ?? null,
    source_namespace: input.sourceNamespace ?? null,
    publisher_label: (input.publisherLabel ?? "").trim(),
    is_public: true,
    published_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
  const { data, error } = await amplifyAdmin()
    .from("lab_records")
    .insert(row)
    .select("*")
    .single()
  if (error) throw new Error(error.message || "Failed to publish lab record")
  return labRecordSchema.parse(data)
}
