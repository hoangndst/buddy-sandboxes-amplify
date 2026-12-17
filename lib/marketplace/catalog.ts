import "server-only"

import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js"
import type { Database } from "@/lib/amplify/database.types"
import { signProfileImageKey } from "@/lib/profile-images"
import { z } from "zod"

const listingSchema = z.object({
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  description: z.string(),
  tags: z.array(z.string()),
  harness_ids: z.array(z.string()),
  system_prompt: z.string(),
  max_steps: z.number().int(),
  timeout_seconds: z.number().int(),
  version: z.string(),
  release_notes: z.string(),
  publisher_name: z.string(),
  published_at: z.string(),
  updated_at: z.string(),
  avatar_key: z.string().nullable(),
})

export type MarketplaceAgentListing = {
  slug: string
  name: string
  summary: string
  description: string
  tags: string[]
  harnessIds: string[]
  systemPrompt: string
  maxSteps: number
  timeoutSeconds: number
  version: string
  releaseNotes: string
  publisherName: string
  publishedAt: string
  updatedAt: string
  avatarUrl: string | null
}

const fields =
  "slug,name,summary,description,tags,harness_ids,system_prompt,max_steps,timeout_seconds,version,release_notes,publisher_name,published_at,updated_at,avatar_key"

async function mapListing(
  row: z.infer<typeof listingSchema>
): Promise<MarketplaceAgentListing> {
  const avatarUrl = await signProfileImageKey(row.avatar_key).catch(() => null)
  return {
    slug: row.slug,
    name: row.name,
    summary: row.summary,
    description: row.description,
    tags: row.tags,
    harnessIds: row.harness_ids,
    systemPrompt: row.system_prompt,
    maxSteps: row.max_steps,
    timeoutSeconds: row.timeout_seconds,
    version: row.version,
    releaseNotes: row.release_notes,
    publisherName: row.publisher_name,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    avatarUrl,
  }
}

export async function listMarketplaceAgents(
  options: {
    query?: string
    tag?: string
    limit?: number
    offset?: number
  } = {}
): Promise<MarketplaceAgentListing[]> {
  const limit = Math.min(Math.max(options.limit ?? 48, 1), 100)
  const client = createClientFromEnv<Database>()
  let request = client
    .from("marketplace_agent_listings")
    .select(fields)
    .order("name", { ascending: true })
    .order("slug")
  const offset = Math.max(options.offset ?? 0, 0)
  request = request.range(offset, offset + limit - 1)
  const query = options.query?.trim().slice(0, 100)
  if (query) {
    // Restrict the query alphabet so PostgREST filter syntax cannot be injected.
    const safeQuery = query
      .replace(/[^\p{L}\p{N} -]/gu, " ")
      .trim()
      .replace(/\s+/g, " ")
    if (safeQuery)
      request = request.or(
        `name.ilike.%${safeQuery}%,summary.ilike.%${safeQuery}%`
      )
  }
  if (options.tag) {
    const tag = options.tag.trim()
    if (!/^[a-z0-9][a-z0-9 -]{0,31}$/.test(tag)) return []
    request = request.contains("tags", [tag])
  }
  const { data, error } = await request
  if (error)
    throw new Error("Marketplace catalog request failed: " + error.message)
  return Promise.all(
    z
      .array(listingSchema)
      .parse(data ?? [])
      .map(mapListing)
  )
}

export async function getMarketplaceAgent(
  slug: string
): Promise<MarketplaceAgentListing | null> {
  const safeSlug = z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .parse(slug)
  const { data, error } = await createClientFromEnv<Database>()
    .from("marketplace_agent_listings")
    .select(fields)
    .eq("slug", safeSlug)
    .maybeSingle()
  if (error)
    throw new Error("Marketplace listing request failed: " + error.message)
  if (!data) return null
  return mapListing(listingSchema.parse(data))
}

export async function listMarketplaceTags() {
  const client = createClientFromEnv<Database>()
  const tags = new Set<string>()
  for (let offset = 0; ; offset += 250) {
    const { data, error } = await client
      .from("marketplace_agent_listings")
      .select("tags")
      .order("slug")
      .range(offset, offset + 249)
    if (error) throw new Error("Could not load tags")
    for (const listing of data ?? [])
      for (const tag of listing.tags) tags.add(tag)
    if (!data || data.length < 250) break
  }
  return [...tags].sort()
}
