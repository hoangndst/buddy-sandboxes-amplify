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
