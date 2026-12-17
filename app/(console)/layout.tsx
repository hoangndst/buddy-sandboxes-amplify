import { redirect } from "next/navigation"

import { ConsoleFrame } from "@/components/console-frame"
import { buddyParsed, load } from "@/lib/buddy"
import { namespaceListSchema, whoamiSchema } from "@/lib/schemas"
import { getProfileImageUrl } from "@/lib/profile-images"
import { getSession } from "@/lib/session"

export default async function ConsoleLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session.token) redirect("/login")

  let identityResult = await load(() =>
    buddyParsed("auth/whoami", whoamiSchema)
  )
  let omitNamespace = false
  if ("error" in identityResult && identityResult.status === 403) {
    // Stale activeNamespace bricks whoami; retry without the header and reset.
    delete session.activeNamespace
    omitNamespace = true
    identityResult = await load(() =>
      buddyParsed("auth/whoami", whoamiSchema, { namespace: null })
    )
  }
  if ("error" in identityResult) {
    throw new Error(identityResult.error)
  }
  const identity = identityResult.data
  if (omitNamespace) {
    // Prefer recovered identity namespace for this request's buddy calls.
    session.activeNamespace =
      identity.activeNamespace || identity.namespace || undefined
  }

  const listed = await load(() =>
    buddyParsed(
      "namespaces",
      namespaceListSchema,
      omitNamespace ? { namespace: null } : undefined
    )
  )
  const namespaces = "data" in listed ? (listed.data.items ?? []) : []
  const namespace = identity.activeNamespace || identity.namespace
  const userImageUrl = await getProfileImageUrl(
    "user",
    "",
    identity.user
  ).catch(() => null)
  const current = namespaces.find((item) => item.name === namespace)
  return (
    <ConsoleFrame
      user={identity.user}
      userImageUrl={userImageUrl}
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
