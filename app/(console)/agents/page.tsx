import { AgentsConsole } from "@/components/agents-console"
import { buddyParsed, load } from "@/lib/buddy"
import { agentListSchema, whoamiSchema } from "@/lib/schemas"
import { getAgentProfileImageUrls } from "@/lib/profile-images"

export const metadata = { title: "Agents" }

export default async function AgentsPage() {
  const [result, identity] = await Promise.all([
    load(() => buddyParsed("agents", agentListSchema)),
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
  ])
  const current = "data" in identity ? identity.data : null
  const canManage = current?.role === "admin"
  const namespace = current?.activeNamespace || current?.namespace || ""
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    canManage || namespaceRole === "owner" || namespaceRole === "admin"
  const agents = "error" in result ? [] : (result.data.agents ?? [])
  const imageUrls = await getAgentProfileImageUrls(agents).catch(
    () => new Map()
  )
  return (
    <div className="mx-auto w-full max-w-7xl">
      <AgentsConsole
        agents={agents}
        imageUrls={Object.fromEntries(imageUrls)}
        loadFailed={"error" in result}
        canManage={canManage}
        canManageNamespace={canManageNamespace}
        namespace={namespace}
      />
    </div>
  )
}
