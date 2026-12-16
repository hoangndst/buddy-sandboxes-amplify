import "server-only"

import { BuddyError, buddyParsed } from "@/lib/buddy"
import { whoamiSchema } from "@/lib/schemas"
import { getSession } from "@/lib/session"

export function canEditAgent(input: {
  platformRole?: string
  namespaceRole?: string
  activeNamespace?: string
  ownerKind?: string
  ownerNamespace?: string
}) {
  if (input.platformRole === "admin") return true
  if (input.ownerKind === "platform") return false
  const activeNamespace = input.activeNamespace?.trim() ?? ""
  if (!activeNamespace || input.ownerNamespace !== activeNamespace) return false
  if (input.ownerKind !== "namespace") return true
  return input.namespaceRole === "owner" || input.namespaceRole === "admin"
}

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
