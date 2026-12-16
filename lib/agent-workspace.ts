export type WorkspaceAgent = {
  ownerKind?: string | null
  ownerNamespace?: string | null
}

export function inWorkspace(agent: WorkspaceAgent, namespace: string) {
  return agent.ownerNamespace
    ? agent.ownerNamespace === namespace
    : agent.ownerKind === "platform"
}
