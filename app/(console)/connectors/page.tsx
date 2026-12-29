import { ConnectorsConsole } from "./connectors-console"
import { buddyParsed, load } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"

export const metadata = { title: "Connectors" }

export default async function ConnectorsPage() {
  const identity = await load(() => buddyParsed("auth/whoami", whoamiSchema))
  const current = "data" in identity ? identity.data : null
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const platformAdmin = current?.role === "admin"
  const canManageNamespace =
    platformAdmin || namespaceRole === "owner" || namespaceRole === "admin"
  const namespace = current?.activeNamespace || current?.namespace || ""
  return (
    <ConnectorsConsole
      key={namespace}
      canManageNamespace={canManageNamespace}
      platformAdmin={platformAdmin}
    />
  )
}
