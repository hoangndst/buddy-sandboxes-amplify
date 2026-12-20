import { ThreadsConsole } from "@/components/threads-console"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import { resourceId } from "@/lib/names"
import { threadListSchema } from "@/lib/schemas"
import { workspaceChoices } from "@/lib/workspace-choices"

export default async function ThreadsPage({
  searchParams,
}: {
  searchParams: Promise<{ agent?: string; page?: string }>
}) {
  const [query, choices] = await Promise.all([searchParams, workspaceChoices()])
  if ("error" in choices) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Request failed</AlertTitle>
        <AlertDescription>{choices.error}</AlertDescription>
      </Alert>
    )
  }
  const requestedAgent = resourceId.safeParse(query.agent ?? "")
  const activeAgent =
    choices.agentProfiles.find(
      (agent) => requestedAgent.success && agent.id === requestedAgent.data
    ) ?? choices.agentProfiles[0]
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
      agents={choices.agentProfiles}
      agentChoices={choices.agents}
      sandboxes={choices.sandboxes}
    />
  )
}
