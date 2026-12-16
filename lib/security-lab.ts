import "server-only"

import { amplifyConfigured } from "@/lib/amplify"

export type ControlStatus =
  "configured" | "observed" | "tested" | "passed" | "failed" | "untested"

export type SecurityControl = {
  id: string
  area: string
  title: string
  detail: string
  status: ControlStatus
  evidence: string
}

function hasSecret(name: string) {
  const value = process.env[name]
  return Boolean(value && value.trim().length > 0)
}

/**
 * Live Security Lab matrix from how this console is actually wired.
 * Statuses are observed from config and code paths. None invent a pass
 * without a real check.
 */
export function securityControls(): SecurityControl[] {
  const buddyUrl = hasSecret("BUDDY_API_URL")
  const sessionPassword = hasSecret("SESSION_PASSWORD")
  const amplify = amplifyConfigured()
  const nodeEnv = process.env.NODE_ENV ?? "development"
  const hostCookie =
    nodeEnv === "production" ? "__Host-buddy_session" : "buddy_session"

  return [
    {
      id: "buddy-api-origin",
      area: "API boundary",
      title: "Buddy API origin from server env",
      detail:
        "BUDDY_API_URL is read only on the server. No NEXT_PUBLIC_ API origin.",
      status: buddyUrl ? "observed" : "failed",
      evidence: buddyUrl
        ? "BUDDY_API_URL is set in the process environment."
        : "BUDDY_API_URL is missing.",
    },
    {
      id: "session-secret",
      area: "Session",
      title: "Encrypted iron-session cookie",
      detail: `Session cookie ${hostCookie} requires SESSION_PASSWORD (≥32 chars).`,
      status: sessionPassword ? "observed" : "failed",
      evidence: sessionPassword
        ? "SESSION_PASSWORD is set."
        : "SESSION_PASSWORD is missing.",
    },
    {
      id: "no-public-secrets",
      area: "Secrets",
      title: "No secrets in NEXT_PUBLIC_*",
      detail:
        "API origin and session password stay server-only. Publishable Amplify key is public by design.",
      status: "configured",
      evidence:
        "AGENTS.md and deployment runbook forbid secrets in NEXT_PUBLIC_*.",
    },
    {
      id: "fork-previews",
      area: "Deploy",
      title: "Fork pull request builds disabled",
      detail:
        "Preview must not run fork code with this app's environment role.",
      status: "configured",
      evidence:
        "deployment.md sets deploy-on-fork-pull-request disable on preview.",
    },
    {
      id: "amplify-lab-storage",
      area: "Lab storage",
      title: "Amplify Postgres for published records",
      detail:
        "lab_records stores Explorer/Arena/Evidence/Security snapshots. Writes are service_role only.",
      status: amplify ? "observed" : "untested",
      evidence: amplify
        ? "AMPLIFY_BACKEND_URL and publishable key are set."
        : "Amplify backend env is not configured on this process.",
    },
    {
      id: "lab-rls",
      area: "Lab storage",
      title: "RLS: anon reads public rows only",
      detail:
        "Anonymous select is limited to is_public = true. No anon write grants.",
      status: amplify ? "configured" : "untested",
      evidence:
        "Migration lab_records_select_public + select-only grants for anon.",
    },
    {
      id: "buddy-auth-primary",
      area: "Identity",
      title: "Buddy sign-in is the account system",
      detail:
        "Amplify email auth may exist on the backend. The console does not use it as a second login.",
      status: "configured",
      evidence: "Login posts Buddy sessions / GitHub handoff only.",
    },
    {
      id: "proxy-gate",
      area: "Access",
      title: "Console routes require a session",
      detail:
        "proxy.ts sends unsigned browsers to /login except public app and asset paths.",
      status: "configured",
      evidence: "isPublicAppPath allowlist; lab routes are public by design.",
    },
    {
      id: "gitleaks-ci",
      area: "Supply chain",
      title: "gitleaks on pull requests",
      detail: "GitHub Actions scans history for leaked secrets.",
      status: "configured",
      evidence: "CI secrets job runs gitleaks.",
    },
    {
      id: "sandbox-isolation",
      area: "Runtime",
      title: "Sandbox network and workspace controls",
      detail:
        "Create form can send network limits. Isolation mode is only shown when the API returns it.",
      status: "untested",
      evidence:
        "No automated probe of a live sandbox network policy in this app yet.",
    },
  ]
}
