export type WorkspaceAgent = {
  ownerKind?: string | null
  ownerNamespace?: string | null
}

export type Agent = WorkspaceAgent & {
  id: string
  name: string
}

export function inWorkspace(agent: WorkspaceAgent, namespace: string) {
  return agent.ownerNamespace
    ? agent.ownerNamespace === namespace
    : agent.ownerKind === "platform"
}
