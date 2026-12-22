export function sortAgentsByRecentThread<
  T extends { id: string; name: string },
>(
  agents: T[],
  threads: { agentId?: string | null; updatedAt?: string | null }[]
) {
  const latestByAgent = new Map<string, number>()
  for (const thread of threads) {
    if (!thread.agentId) continue
    const timestamp = new Date(thread.updatedAt || 0).getTime()
    if (
      Number.isFinite(timestamp) &&
      timestamp > (latestByAgent.get(thread.agentId) ?? 0)
    ) {
      latestByAgent.set(thread.agentId, timestamp)
    }
  }
  return [...agents].sort((a, b) => {
    const aTime = latestByAgent.get(a.id) ?? 0
    const bTime = latestByAgent.get(b.id) ?? 0
    return bTime - aTime || a.name.localeCompare(b.name)
  })
}
