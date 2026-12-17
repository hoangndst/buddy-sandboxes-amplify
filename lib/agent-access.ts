import "server-only"

import { BuddyError, buddyParsed } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"
import { getSession } from "@/lib/session"

export { canEditAgent } from "@/lib/agent-authorization"

export async function editorAccess() {
  const session = await getSession()
  const fallback = {
    platformRole: session.role,
    namespaceRole: undefined as string | undefined,
    activeNamespace: session.activeNamespace || session.namespace || "",
  }
  try {
    const identity = await buddyParsed("auth/whoami", whoamiSchema)
    return {
      platformRole: identity.role || fallback.platformRole,
      namespaceRole: identity.activeNamespaceRole,
      activeNamespace:
        identity.activeNamespace ||
        identity.namespace ||
        fallback.activeNamespace,
    }
  } catch (error) {
    if (error instanceof BuddyError) return fallback
    throw error
  }
}
