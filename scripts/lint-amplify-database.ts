import { execFileSync } from "node:child_process"

const output = execFileSync(
  "aws",
  [
    "amplifygen3",
    "local",
    "db",
    "lint",
    "--schema",
    "public",
    "--fail-on",
    "error",
    "--output",
    "json",
  ],
  { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] }
)
const findings = JSON.parse(output) as Array<{
  level: string
  lint: string
  object: string
}>

const privateTables = new Set([
  "marketplace_agent_drafts",
  "marketplace_audit_events",
  "profile_image_uploads",
  "profile_images",
])
const unexpected = findings.filter(
  (finding) =>
    !(
      finding.level === "warning" &&
      finding.lint === "no_api_grant" &&
      privateTables.has(finding.object)
    )
)

if (unexpected.length) {
  throw new Error(
    `Amplify database lint findings: ${JSON.stringify(unexpected)}`
  )
}

console.log(
  `Amplify database lint passed (${findings.length} intentional private-table warning${findings.length === 1 ? "" : "s"}).`
)
