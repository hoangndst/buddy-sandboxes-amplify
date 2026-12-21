import { ThreadsConsole } from "@/components/threads-console"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { threadListSchema } from "@/lib/schemas"
import { workspaceChoices } from "@/lib/workspace-choices"
import { sortAgentsByRecentThread } from "@/lib/agent-order"
import { getAgentProfileImageUrls } from "@/lib/profile-images"

export default async function ThreadsPage({
  searchParams,
}: {
  searchParams: Promise<{ agent?: string; page?: string }>
}) {
  const [query, choices, recentThreads] = await Promise.all([
    searchParams,
    workspaceChoices(),
    load(() => buddyParsed("threads?limit=100", threadListSchema)),
  ])
  if ("error" in choices) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{choices.error}</AlertDescription>
      </Alert>
    )
  }
  const agents = sortAgentsByRecentThread(
    choices.agentProfiles,
    "error" in recentThreads ? [] : (recentThreads.data.threads ?? [])
  )
  const agentOrder = new Map(agents.map((agent, index) => [agent.id, index]))
  const agentChoices = [...choices.agents].sort(
    (a, b) =>
      (agentOrder.get(a.value) ?? Number.MAX_SAFE_INTEGER) -
      (agentOrder.get(b.value) ?? Number.MAX_SAFE_INTEGER)
  )
  const imageUrls = await getAgentProfileImageUrls(agents).catch(
    () => new Map()
  )
  const requestedAgent = resourceId.safeParse(query.agent ?? "")
  const activeAgent =
    agents.find(
      (agent) => requestedAgent.success && agent.id === requestedAgent.data
    ) ?? agents[0]
  const page = Math.max(1, Number.parseInt(query.page ?? "", 10) || 1)
  const params = new URLSearchParams({
    agentId: activeAgent?.id ?? "",
    limit: "20",
    offset: String((page - 1) * 20),
  })
  const result = activeAgent
    ? await load(() => buddyParsed(`threads?${params}`, threadListSchema))
    : { data: { threads: [], total: 0 } }
  if ("error" in result) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{result.error}</AlertDescription>
      </Alert>
    )
  }
  return (
    <ThreadsConsole
      threads={result.data.threads ?? []}
      total={result.data.total}
      page={page}
      selectedAgentId={activeAgent?.id ?? ""}
      agents={agents}
      agentImageUrls={Object.fromEntries(imageUrls)}
      agentChoices={agentChoices}
      sandboxes={choices.sandboxes}
    />
  )
}
