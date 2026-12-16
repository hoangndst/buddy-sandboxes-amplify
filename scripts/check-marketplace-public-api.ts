import { readFile } from "node:fs/promises"

const localConfig = JSON.parse(
  await readFile("amplify.local.json", "utf8")
) as { local?: { endpoint?: string } }
const endpoint = localConfig.local?.endpoint
if (!endpoint) throw new Error("Amplify local endpoint is not configured")

for (const [table, column] of [
  ["marketplace_agent_listings", "slug"],
  ["marketplace_agent_versions", "listing_slug"],
] as const) {
  const response = await fetch(
    `${endpoint}/rest/${table}?select=${column}&limit=1`,
    { headers: { apikey: "hpk_v1.local" } }
  )
  const body = await response.text()
  if (!response.ok) {
    throw new Error(
      `Anonymous Data API read failed for ${table} (${response.status}): ${body.slice(0, 300)}`
    )
  }
  const rows: unknown = JSON.parse(body)
  if (!Array.isArray(rows)) {
    throw new Error(
      `Anonymous Data API response for ${table} was not a row list`
    )
  }
}

for (const [table, column] of [
  ["marketplace_agent_drafts", "id"],
  ["marketplace_agent_listings", "model_name"],
  ["marketplace_agent_versions", "model_name"],
  ["marketplace_audit_events", "actor_subject"],
  ["marketplace_agent_listings", "id"],
  ["marketplace_agent_versions", "source_snapshot"],
] as const) {
  const response = await fetch(
    `${endpoint}/rest/${table}?select=${column}&limit=0`,
    { headers: { apikey: "hpk_v1.local" } }
  )
  if (response.status !== 401 || (await response.json()).code !== "42501") {
    throw new Error(
      `Expected anonymous access to ${table}.${column} to be denied (${response.status})`
    )
  }
}

console.log("Anonymous catalog reads and private data restrictions passed.")
