import "server-only"
import { fromNodeProviderChain } from "@aws-sdk/credential-providers"
import { createClient } from "@aws-amplifygen3/backend-client-js"
import type { Database } from "./database.types"

const credentials = fromNodeProviderChain()

/** Call only after checking the current Buddy identity and target namespace. */
export function adminClient() {
  const url = process.env.AMPLIFY_BACKEND_URL
  if (!url) throw new Error("Amplify backend is not configured")
  const endpoint = new URL(url)
  const local =
    endpoint.protocol === "http:" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname)
  if (!local && endpoint.protocol !== "https:")
    throw new Error("Amplify requires HTTPS")
  return createClient<Database>(url, {
    awsCredentialsProvider: local
      ? async () => ({ accessKeyId: "local", secretAccessKey: "local" })
      : credentials,
  })
}
