import { ConsoleFrame } from "@/components/console-frame"
import { buddyParsed, load } from "@/lib/buddy"
import { namespaceListSchema, whoamiSchema } from "@/lib/schemas"
import { getProfileImageUrl } from "@/lib/profile-images"
import { getSession, sessionIsCurrent } from "@/lib/session"

export default async function MarketplaceLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  const namespace = session.activeNamespace || session.namespace || ""
  if (!sessionIsCurrent(session) || !session.user || !namespace) {
    return <ConsoleFrame publicOnly>{children}</ConsoleFrame>
  }

  const [identity, namespaces] = await Promise.all([
    load(() => buddyParsed("auth/whoami", whoamiSchema)),
    load(() => buddyParsed("namespaces", namespaceListSchema)),
  ])
  if ("error" in identity) {
    return <ConsoleFrame publicOnly>{children}</ConsoleFrame>
  }
  const availableNamespaces =
    "data" in namespaces ? (namespaces.data.items ?? []) : []
  const activeNamespace =
    identity.data.activeNamespace || identity.data.namespace || namespace
  const active = availableNamespaces.find(
    (item) => item.name === activeNamespace
  )
  const userImageUrl = await getProfileImageUrl(
    "user",
    "",
    identity.data.user
  ).catch(() => null)

  return (
    <ConsoleFrame
      user={identity.data.user}
      userImageUrl={userImageUrl}
      namespace={activeNamespace}
      namespaceLabel={
        identity.data.activeNamespaceDisplayName ||
        active?.displayName ||
        namespace
      }
      namespaceRole={identity.data.activeNamespaceRole || active?.role}
      namespaces={availableNamespaces}
      ownedCount={identity.data.ownedNamespaces}
      maxOwned={identity.data.effectiveMaxOwnedNamespaces}
      role={identity.data.role}
    >
      {children}
    </ConsoleFrame>
  )
}
