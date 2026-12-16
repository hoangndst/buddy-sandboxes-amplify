import { redirect } from "next/navigation"

import { ConsoleFrame } from "@/components/console-frame"
import { buddyParsed, load } from "@/lib/buddy"
import { namespaceListSchema, whoamiSchema } from "@/lib/schemas"
import { getSession } from "@/lib/session"

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session.token) redirect("/login")
  const identity = await buddyParsed("auth/whoami", whoamiSchema)
  const listed = await load(() =>
    buddyParsed("namespaces", namespaceListSchema)
  )
  const namespaces = "data" in listed ? (listed.data.items ?? []) : []
  const namespace = identity.activeNamespace || identity.namespace
  const current = namespaces.find((item) => item.name === namespace)
  return (
    <ConsoleFrame
      user={identity.user}
      namespace={namespace}
      namespaceLabel={
        identity.activeNamespaceDisplayName || current?.displayName || namespace
      }
      namespaceRole={identity.activeNamespaceRole || current?.role}
      namespaces={namespaces}
      ownedCount={identity.ownedNamespaces}
      maxOwned={identity.effectiveMaxOwnedNamespaces}
      role={identity.role}
    >
      {children}
    </ConsoleFrame>
  )
}
