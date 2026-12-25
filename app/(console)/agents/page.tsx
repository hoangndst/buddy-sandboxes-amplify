import { AgentsConsole } from "@/components/agents-console"
import { buddyParsed, load } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"

export const metadata = { title: "Agents" }

export default async function AgentsPage() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  const current = "data" in identity ? identity.data : null
  const canManage = current?.role === "admin"
  const namespace = current?.activeNamespace || current?.namespace || ""
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    canManage || namespaceRole === "owner" || namespaceRole === "admin"
  return (
    <div className="mx-auto w-full max-w-7xl">
      <AgentsConsole
        canManage={canManage}
        canManageNamespace={canManageNamespace}
        namespace={namespace}
      />
    </div>
  )
}
