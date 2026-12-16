import { AgentsConsole } from "@/components/agents-console"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { agentListSchema, whoamiSchema } from "@/lib/schemas"

export default async function AgentsPage() {
  const [result, identity] = await Promise.all([
    load(() => buddyParsed("agents", agentListSchema)),
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
  ])
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  const role =
    "data" in identity
      ? (identity.data.activeNamespaceRole ?? "member")
      : "member"
  const platformAdmin =
    "data" in identity ? identity.data.role === "admin" : false
  const canCreate = platformAdmin || role === "owner" || role === "admin"
  return (
    <AgentsConsole agents={result.data.agents ?? []} canCreate={canCreate} />
  )
}
