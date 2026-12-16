import { z } from "zod"

// Buddy and Amplify can encode UTC as Z or +00:00. Keep sub-millisecond precision.
export const marketplaceTimestampSchema = z.iso.datetime({ offset: true })

const tagSchema = z
  .string()
  .trim()
  .min(1)
  .max(32)
  .regex(/^[a-z0-9][a-z0-9 -]*$/)

const snapshotSchema = z.record(z.string(), z.unknown())

/** The form and server action may write only these fields. */
export const marketplaceDraftInputSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    summary: z.string().trim().min(1).max(240),
    description: z.string().trim().max(5000),
    tags: z
      .array(tagSchema)
      .min(1)
      .max(8)
      .transform((tags) => [...new Set(tags)]),
    harnessIds: z.array(z.string().trim().min(1).max(80)).min(1).max(8),
    modelName: z.string().trim().max(200).nullable(),
    systemPrompt: z.string().trim().min(1).max(20000),
    maxSteps: z.number().int().positive().max(100),
    timeoutSeconds: z.number().int().positive().max(3600),
    version: z.string().trim().min(1).max(32),
    releaseNotes: z.string().trim().max(2000),
  })
  .strict()

export const marketplaceCreateDraftInputSchema = marketplaceDraftInputSchema
  .extend({
    sourceAgentId: z.string().trim().min(1).max(200),
    publisherName: z.string().trim().min(1).max(100),
    sourceNamespace: z.string().trim().min(1).max(200),
    sourceAgentUpdatedAt: marketplaceTimestampSchema.nullable(),
  })
  .strict()

/** Raw PostgREST/Data API record shape, validated at the boundary. */
export const marketplaceDraftRecordSchema = z.object({
  id: z.string().uuid(),
  slug: z.string(),
  status: z.enum(["draft", "published", "withdrawn"]),
  revision: z.number().int().positive(),
  source_agent_id: z.string().nullable(),
  source_namespace: z.string().nullable(),
  source_agent_updated_at: marketplaceTimestampSchema.nullable(),
  source_snapshot: snapshotSchema,
  created_by: z.string(),
  updated_by: z.string(),
  publisher_name: z.string(),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  harness_ids: z.array(z.string()),
  model_name: z.string().nullable(),
  system_prompt: z.string(),
  max_steps: z.number().int(),
  timeout_seconds: z.number().int(),
  version: z.string(),
  release_notes: z.string(),
  created_at: marketplaceTimestampSchema,
  updated_at: marketplaceTimestampSchema,
})

export const marketplaceVersionSnapshotSchema = z.object({
  sourceAgentId: z.string().nullable(),
  sourceNamespace: z.string().nullable(),
  sourceAgentUpdatedAt: marketplaceTimestampSchema
    .pipe(z.coerce.date())
    .nullable(),
  sourceSnapshot: snapshotSchema,
  version: z.string(),
  publishedAt: marketplaceTimestampSchema.pipe(z.coerce.date()),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  harnessIds: z.array(z.string()),
  modelName: z.string().nullable(),
  systemPrompt: z.string(),
  maxSteps: z.number().int(),
  timeoutSeconds: z.number().int(),
})

export const marketplaceDraftStateSchema = z.object({
  id: z.string().uuid(),
  revision: z.number().int().positive(),
})
