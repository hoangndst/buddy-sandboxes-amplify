export type MarketplaceNamespaceActor = {
  activeNamespace?: string | null
  namespace?: string | null
  activeNamespaceRole?: string | null
}

export function canManageMarketplaceNamespace(
  actor: MarketplaceNamespaceActor,
  targetNamespace: string | null | undefined
) {
  const activeNamespace = actor.activeNamespace || actor.namespace
  return Boolean(
    activeNamespace?.trim() &&
    ["owner", "admin"].includes(actor.activeNamespaceRole ?? "") &&
    activeNamespace === targetNamespace
  )
}

export function canPublishMarketplaceAgent(
  actor: MarketplaceNamespaceActor,
  agent: { ownerKind?: string; ownerNamespace?: string }
) {
  return (
    agent.ownerKind === "namespace" &&
    canManageMarketplaceNamespace(actor, agent.ownerNamespace)
  )
}
