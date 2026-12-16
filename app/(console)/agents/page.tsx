import Link from "next/link"

import { AgentsConsole } from "@/components/agents-console"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { buddyParsed, load } from "@/lib/buddy"
import { agentListSchema, whoamiSchema } from "@/lib/schemas"

export const metadata = { title: "Agents" }

export default async function AgentsPage() {
  const [result, identity] = await Promise.all([
    load(() => buddyParsed("agents", agentListSchema)),
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
  ])
  if ("error" in result) {
    return (
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <Alert variant="destructive">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{result.error}</AlertDescription>
        </Alert>
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link href="/agents" />}
        >
          Retry loading agents
        </Button>
      </div>
    )
  }
  const current = "data" in identity ? identity.data : null
  const canManage = current?.role === "admin"
  const namespace = current?.activeNamespace || current?.namespace || ""
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    canManage || namespaceRole === "owner" || namespaceRole === "admin"
  return (
    <div className="mx-auto w-full max-w-7xl">
      <AgentsConsole
        agents={result.data.agents ?? []}
        canManage={canManage}
        canManageNamespace={canManageNamespace}
        namespace={namespace}
      />
    </div>
  )
}
