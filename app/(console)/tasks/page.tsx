import {
  TasksConsole,
  type TaskAgent,
  type TaskCredential,
} from "@/components/tasks-console"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { buddyParsed, load } from "@/lib/buddy"
import {
  agentListSchema,
  credentialListSchema,
  taskListSchema,
  whoamiSchema,
} from "@/lib/schemas"

export default async function TasksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = await searchParams
  const openCreate = params.create === "1" || params.create === "true"
  const [result, agentsResult, credentialsResult, identity] = await Promise.all(
    [
      load(() => buddyParsed("tasks", taskListSchema)),
      load(() => buddyParsed("agents", agentListSchema)),
      load(() => buddyParsed("credentials", credentialListSchema)),
      load(() => buddyParsed("auth/whoami", whoamiSchema)),
    ]
  )
  const current = "data" in identity ? identity.data : null
  const namespaceRole = current?.activeNamespaceRole ?? "member"
  const canManageNamespace =
    current?.role === "admin" ||
    namespaceRole === "owner" ||
    namespaceRole === "admin"
  const userId = current?.user ?? ""
  if ("error" in result) {
    return (
      <div className="mx-auto grid w-full max-w-7xl gap-4">
        <Alert variant="destructive">
          <AlertTitle>Request failed</AlertTitle>
          <AlertDescription>{result.error}</AlertDescription>
        </Alert>
        <form action="/tasks">
          <button
            type="submit"
            className="inline-flex h-8 items-center rounded-none border border-input px-3 text-xs"
          >
            Retry loading tasks
          </button>
        </form>
      </div>
    )
  }

  const agents: TaskAgent[] =
    "error" in agentsResult
      ? []
      : (agentsResult.data.agents ?? []).map((agent) => ({
          id: agent.id,
          name: agent.name,
          harnessId: agent.harnessId,
          enabled: agent.enabled,
          credentialId: agent.credentialId,
          credentialName: agent.credentialName,
          credentialService: agent.credentialService,
        }))

  const credentials: TaskCredential[] =
    "error" in credentialsResult
      ? []
      : (credentialsResult.data.items ?? []).map((item) => ({
          id: item.id,
          service: item.service,
          name: item.name,
          scope: item.scope,
        }))

  return (
    <TasksConsole
      tasks={result.data.tasks ?? []}
      agents={agents}
      credentials={credentials}
      userId={userId}
      canManageNamespace={canManageNamespace}
      initialCreateOpen={openCreate}
    />
  )
}
