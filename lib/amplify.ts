import "server-only"

import { createClientFromEnv } from "@aws-amplifygen3/backend-client-js"

function isLoopbackBackend(url: string) {
  try {
    const host = new URL(url).hostname
    return host === "localhost" || host === "127.0.0.1" || host === "::1"
  } catch {
    return false
  }
}

/** Anonymous Data API client. RLS limits reads to public rows. */
export function amplifyAnon() {
  return createClientFromEnv()
}

/**
 * Service-role client for server publishes after a Buddy session check.
 * Local stack accepts placeholder SigV4 credentials. Never expose to the browser.
 * Cloud publish waits until the Amplify backend is created with an explicit yes.
 */
export function amplifyAdmin() {
  const url = process.env.AMPLIFY_BACKEND_URL?.trim() ?? ""
  if (!isLoopbackBackend(url)) {
    throw new Error(
      "Cloud Amplify lab publishes need a deployed backend. Ask before creating it."
    )
  }
  return createClientFromEnv({
    awsCredentialsProvider: async () => ({
      accessKeyId: "local",
      secretAccessKey: "local",
    }),
  })
}

export function amplifyConfigured() {
  return Boolean(
    process.env.AMPLIFY_BACKEND_URL?.trim() &&
    process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY?.trim()
  )
}
